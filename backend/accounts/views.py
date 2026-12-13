
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from django.utils.decorators import method_decorator
from django.contrib.auth import (
    authenticate,
    login,
    logout,
    get_user_model,
)
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.conf import settings
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode

from rest_framework.decorators import api_view
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from .serializers import (
    RegistrationSerializer,
    ProfilePhotoUploadSerializer,
    PublicCustomerProfileSerializer,
    AccountSettingsSerializer,
    ChangePasswordSerializer,
)

from .models import CustomerProfile


User = get_user_model()


@api_view(['GET'])
def health_check(request):
    return Response({
        'status': 'success',
        'message': 'Property Rental API is running!'
    })


@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        'message': 'CSRF cookie set successfully'
    })


class RegistrationAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegistrationSerializer(data=request.data)

        if serializer.is_valid():
            user_data = serializer.save()
            return Response(
                user_data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


@method_decorator(csrf_protect, name='dispatch')
class LoginAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):
        username = request.data.get('username')
        password = request.data.get('password')

        if not username or not password:
            return Response(
                {'error': 'Username and password are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(
            request,
            username=username,
            password=password
        )

        if user is None:
            return Response(
                {'error': 'Invalid username or password.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        login(request, user)

        role = 'admin' if user.is_superuser else 'customer'

        return Response({
            'message': 'Login successful.',
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': role
            }
        }, status=status.HTTP_200_OK)


@method_decorator(csrf_protect, name='dispatch')
class LogoutAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        logout(request)

        return Response(
            {'message': 'Logout successful.'},
            status=status.HTTP_200_OK
        )


class CurrentUserAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        role = 'admin' if user.is_superuser else 'customer'

        profile = CustomerProfile.objects.filter(
            user=user
        ).first()

        profile_photo = None

        if profile and profile.profile_photo:
            profile_photo = request.build_absolute_uri(
                profile.profile_photo.url
            )

        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': role,
            'profile_photo': profile_photo,
            'is_authenticated': True
        }, status=status.HTTP_200_OK)


class ProfilePhotoUploadAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):
        profile, created = CustomerProfile.objects.get_or_create(
            user=request.user
        )

        serializer = ProfilePhotoUploadSerializer(
            profile,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            photo_url = None

            if profile.profile_photo:
                photo_url = request.build_absolute_uri(
                    profile.profile_photo.url
                )

            return Response({
                'message': 'Profile photo uploaded successfully.',
                'profile_photo': photo_url
            }, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )



class AccountSettingsAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        profile, created = CustomerProfile.objects.get_or_create(
            user=user
        )

        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'phone': profile.phone,
            'address': profile.address,
        }, status=status.HTTP_200_OK)

    def put(self, request):
        user = request.user

        profile, created = CustomerProfile.objects.get_or_create(
            user=user
        )

        serializer = AccountSettingsSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            data = serializer.validated_data

            user.username = data['username']
            user.email = data['email']
            user.save()

            profile.phone = data.get('phone', profile.phone)
            profile.address = data.get('address', profile.address)
            profile.save()

            return Response({
                'message': 'Account settings updated successfully.',
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'phone': profile.phone,
                'address': profile.address,
            }, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

class ChangePasswordAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            request.user.set_password(
                serializer.validated_data['new_password']
            )
            request.user.save()

            return Response({
                'message': 'Password changed successfully. Please log in again.'
            }, status=status.HTTP_200_OK)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class PublicCustomerProfileAPIView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, user_id):

        try:
            profile = CustomerProfile.objects.select_related(
                'user'
            ).get(user_id=user_id)

        except CustomerProfile.DoesNotExist:
            return Response(
                {'error': 'Customer profile not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = PublicCustomerProfileSerializer(
            profile,
            context={'request': request}
        )

        customer = profile.user

        properties = customer.properties.filter(
            is_available=True
        ).order_by('-created_at')

        property_data = []

        for prop in properties:
            first_image = prop.images.first()

            property_data.append({
                'id': prop.id,
                'title': prop.title,
                'location': prop.location,
                'listing_type': prop.listing_type,
                'property_type': prop.property_type,
                'rent': prop.rent,
                'sale_price': prop.sale_price,
                'is_available': prop.is_available,
                'created_at': prop.created_at,
                'image': (
                    request.build_absolute_uri(first_image.image.url)
                    if first_image and first_image.image
                    else None
                )
            })

        return Response({
            'customer': serializer.data,
            'member_since': customer.date_joined,
            'total_properties': properties.count(),
            'properties': property_data
        }, status=status.HTTP_200_OK)


# FORGOT PASSWORD - REQUEST RESET EMAIL

class PasswordResetRequestAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        email = request.data.get('email', '').strip()

        if not email:
            return Response(
                {'error': 'Email address is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        users = User.objects.filter(
            email__iexact=email,
            is_active=True
        )

        for user in users:

            uid = urlsafe_base64_encode(
                force_bytes(user.pk)
            )

            token = default_token_generator.make_token(user)

            frontend_url = getattr(
                settings,
                'FRONTEND_URL',
                'http://localhost:5173'
            )

            reset_link = (
                f'{frontend_url}/reset-password/{uid}/{token}'
            )

            message = (
                f'Hello {user.username},\n\n'
                'We received a request to reset your '
                'Angan Properties password.\n\n'
                f'Click the link below to reset your password:\n\n'
                f'{reset_link}\n\n'
                'If you did not request this, you can ignore '
                'this email.\n\n'
                'Angan Properties Team'
            )

            send_mail(
                subject='Reset Your Angan Properties Password',
                message=message,
                from_email=None,
                recipient_list=[user.email],
                fail_silently=False,
            )

        return Response({
            'message': (
                'If an account exists with that email, '
                'a password reset link has been sent.'
            )
        }, status=status.HTTP_200_OK)


# FORGOT PASSWORD - CONFIRM NEW PASSWORD

class PasswordResetConfirmAPIView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        uid = request.data.get('uid')
        token = request.data.get('token')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')

        if not all([uid, token, new_password, confirm_password]):
            return Response(
                {'error': 'All fields are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_password != confirm_password:
            return Response(
                {'error': 'Passwords do not match.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)

        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {'error': 'Invalid or expired reset link.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {'error': 'Invalid or expired reset link.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user=user)

        except Exception as error:
            return Response(
                {'error': list(error.messages)},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()

        return Response({
            'message': 'Your password has been reset successfully.'
        }, status=status.HTTP_200_OK)
