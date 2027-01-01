
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_protect
from django.middleware.csrf import get_token
from django.utils.decorators import method_decorator
from django.contrib.auth import (
    authenticate,
    login,
    logout,
    get_user_model,
)
from django.db import transaction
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
from django.utils.html import escape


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
        'message': 'CSRF cookie set successfully',
        'csrfToken': get_token(request)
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

    def delete(self, request):
        profile = CustomerProfile.objects.filter(
            user=request.user
        ).first()

        if not profile or not profile.profile_photo:
            return Response(
                {'error': 'No profile photo found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            profile.profile_photo.delete(save=False)

            profile.save(update_fields=['profile_photo'])

            return Response({
                'message': 'Profile photo deleted successfully.',
                'profile_photo': None
            }, status=status.HTTP_200_OK)

        except Exception:
            return Response(
                {'error': 'Unable to delete profile photo. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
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


class DeleteAccountAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        user = request.user
        current_password = request.data.get('current_password')

        # Protect administrator accounts
        if user.is_superuser or user.is_staff:
            return Response(
                {'error': 'Administrator accounts cannot be deleted here.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Require current password
        if not current_password:
            return Response(
                {'error': 'Current password is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Verify current password
        if not user.check_password(current_password):
            return Response(
                {'error': 'Incorrect current password.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            with transaction.atomic():
                # Delete only the currently authenticated customer
                user.delete()

            # End the current session
            logout(request)

            return Response(
                {'message': 'Your account has been permanently deleted.'},
                status=status.HTTP_200_OK
            )

        except Exception:
            return Response(
                {'error': 'Unable to delete your account. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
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
            ).rstrip('/')

            reset_link = (
                f'{frontend_url}/reset-password/{uid}/{token}'
            )

            safe_link = escape(reset_link)

            # Plain-text email
            message = (
                f'Hello {user.username},\n\n'
                'We received a request to reset your '
                'Angan Properties password.\n\n'
                'Click the link below to reset your password:\n\n'
                f'{reset_link}\n\n'
                'If you did not request this, you can ignore '
                'this email.\n\n'
                'For security reasons, this link expires after '
                'the configured password-reset timeout.\n\n'
                'Angan Properties Team'
            )

            # Premium HTML email
            html_message = f"""
            <!DOCTYPE html>
            <html>
            <body style="
                margin: 0;
                padding: 30px 12px;
                background-color: #f7f5ef;
                font-family: Arial, sans-serif;
                color: #252b28;
            ">

                <div style="
                    max-width: 560px;
                    margin: 0 auto;
                    background: #ffffff;
                    border-radius: 12px;
                    overflow: hidden;
                ">

                    <div style="
                        background: #173d32;
                        padding: 35px 25px;
                        text-align: center;
                    ">
                        <h1 style="
                            margin: 0;
                            color: #ffffff;
                            font-size: 32px;
                            letter-spacing: 2px;
                        ">
                            angan.
                        </h1>

                        <p style="
                            color: #d5a66b;
                            font-size: 12px;
                            letter-spacing: 3px;
                            margin-bottom: 0;
                        ">
                            PROPERTIES
                        </p>
                    </div>

                    <div style="padding: 40px 30px;">

                        <p style="font-size: 16px;">
                            Hello {escape(user.username)},
                        </p>

                        <h2 style="
                            color: #173d32;
                            font-size: 25px;
                            margin-bottom: 15px;
                        ">
                            Reset Your Password
                        </h2>

                        <p style="
                            color: #626b65;
                            font-size: 15px;
                            line-height: 1.8;
                        ">
                            We received a request to reset the
                            password associated with your
                            Angan Properties account.
                        </p>

                        <p style="
                            color: #626b65;
                            font-size: 15px;
                            line-height: 1.8;
                        ">
                            Click the button below to create
                            a new password.
                        </p>

                        <div style="
                            text-align: center;
                            margin: 35px 0;
                        ">
                            <a href="{safe_link}" style="
                                display: inline-block;
                                background: #173d32;
                                color: #ffffff;
                                text-decoration: none;
                                padding: 16px 32px;
                                border-radius: 6px;
                                font-size: 15px;
                                font-weight: bold;
                            ">
                                Reset My Password
                            </a>
                        </div>

                        <p style="
                            color: #858c86;
                            font-size: 13px;
                            line-height: 1.7;
                        ">
                            If the button doesn't work, copy
                            and paste this link into your browser:
                        </p>

                        <p style="
                            font-size: 12px;
                            line-height: 1.7;
                            word-break: break-all;
                        ">
                            <a href="{safe_link}" style="
                                color: #285747;
                            ">
                                {safe_link}
                            </a>
                        </p>

                        <div style="
                            border-top: 1px solid #e7e5de;
                            margin-top: 30px;
                            padding-top: 20px;
                        ">
                            <p style="
                                color: #858c86;
                                font-size: 13px;
                                line-height: 1.7;
                            ">
                                If you did not request a password
                                reset, you can safely ignore
                                this email. Your password will
                                remain unchanged.
                            </p>
                        </div>

                    </div>

                    <div style="
                        background: #f7f5ef;
                        padding: 22px;
                        text-align: center;
                    ">
                        <p style="
                            color: #173d32;
                            font-size: 13px;
                            margin: 0;
                        ">
                            Angan Properties
                        </p>

                        <p style="
                            color: #858c86;
                            font-size: 11px;
                        ">
                            Find your place. Find your peace.
                        </p>
                    </div>

                </div>

            </body>
            </html>
            """

            send_mail(
                subject='Reset Your Angan Properties Password',
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                html_message=html_message,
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

        token_is_valid = default_token_generator.check_token(user, token)

        print("PASSWORD RESET DEBUG")
        print("User found:", user.pk)
        print("Token received:", bool(token))
        print("Token length:", len(token))
        print("Token valid:", token_is_valid)

        if not token_is_valid:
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
