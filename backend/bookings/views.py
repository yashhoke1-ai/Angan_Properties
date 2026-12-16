
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Count

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import (
    RentalRequest,
    Favourite,
    PropertyReview,
    RentalMessage,
    Notification
)

from .serializers import (
    RentalRequestSerializer,
    FavouriteSerializer,
    PropertyReviewSerializer,
    RentalMessageSerializer,
    NotificationSerializer
)
from properties.models import Property
from django.core.mail import send_mail
from django.conf import settings



# ==========================================
# CREATE PROPERTY ENQUIRY (SALE + RENT)
# ==========================================

class RentalRequestCreateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        property_id = request.data.get('property')
        property_obj = get_object_or_404(Property, pk=property_id)

        if property_obj.owner_id == request.user.id:
            return Response(
                {'error': 'You cannot send an enquiry for your own property.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not property_obj.is_available:
            return Response(
                {'error': 'This property is not available.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing_request = RentalRequest.objects.filter(
            customer=request.user,
            property=property_obj,
            status__in=['pending', 'accepted']
        ).exists()

        if existing_request:
            return Response(
                {'error': 'You already have an active enquiry for this property.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer_data = {
            **request.data,
            'customer': request.user.id
        }

        serializer = RentalRequestSerializer(data=serializer_data)

        if serializer.is_valid():
            rental_request = serializer.save(
                customer=request.user,
                property=property_obj
            )

            Notification.objects.create(
                recipient=property_obj.owner,
                sender=request.user,
                rental_request=rental_request,
                notification_type='new_enquiry',
                title='New Property Enquiry',
                message=(
                    f'{request.user.username} sent an enquiry '
                    f'about your property: {property_obj.title}'
                )
            )
             # Send email notification to the property poster.
            if property_obj.owner.email:
                send_mail(
                    subject='New Property Enquiry - Angan Properties',
                    message=(
                        f'Hello {property_obj.owner.username},\n\n'
                        f'{request.user.username} has sent an enquiry '
                        f'about your property: {property_obj.title}.\n\n'
                        'Please log in to Angan Properties to view '
                        'the enquiry and respond.\n\n'
                        'Angan Properties Team'
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[property_obj.owner.email],
                    fail_silently=True,
                )
            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ==========================================
# CUSTOMER'S PROPERTY ENQUIRIES
# ==========================================

class MyEnquiriesListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        rental_requests = RentalRequest.objects.filter(
            customer=request.user
        ).select_related(
            'property', 'customer'
        ).order_by('-created_at')

        serializer = RentalRequestSerializer(rental_requests, many=True)

        return Response(serializer.data)


# ==========================================
# CUSTOMER'S RECEIVED PROPERTY ENQUIRIES
# ==========================================

class ReceivedEnquiriesListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        rental_requests = RentalRequest.objects.filter(
            property__owner=request.user
        ).select_related(
            'customer', 'property'
        ).order_by('-created_at')

        serializer = RentalRequestSerializer(rental_requests, many=True)

        return Response(serializer.data)



# ==========================================
# CUSTOMER ACCEPT / REJECT ENQUIRY
# ==========================================

class RentalRequestStatusUpdateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, request_id):

        rental_request = get_object_or_404(
            RentalRequest.objects.select_related(
                'customer',
                'property',
                'property__owner'
            ),
            pk=request_id
        )

        # Only the property poster can respond.
        if rental_request.property.owner_id != request.user.id:
            return Response(
                {
                    'error': 'You can only update enquiries for your own properties.'
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Only pending enquiries can be updated.
        if rental_request.status != 'pending':
            return Response(
                {
                    'error': 'Only pending enquiries can be updated.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        new_status = request.data.get('status')

        if new_status not in ['accepted', 'rejected']:
            return Response(
                {
                    'error': 'Status must be accepted or rejected.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update enquiry status.
        rental_request.status = new_status
        rental_request.save(update_fields=['status'])

        status_text = new_status.capitalize()

        # Create in-app notification for the sender.
        Notification.objects.create(
            recipient=rental_request.customer,
            sender=request.user,
            rental_request=rental_request,
            notification_type='enquiry_status',
            title=f'Enquiry {status_text}',
            message=(
                f'Your enquiry for {rental_request.property.title} '
                f'has been {new_status} by the property poster.'
            )
        )

        # Send email notification to the original customer.
        if rental_request.customer.email:

            if new_status == 'accepted':
                email_message = (
                    f'Hello {rental_request.customer.username},\n\n'
                    f'Good news! Your enquiry for '
                    f'{rental_request.property.title} '
                    f'has been accepted by the property poster.\n\n'
                    'Please log in to Angan Properties to continue '
                    'the conversation.\n\n'
                    'Angan Properties Team'
                )
                email_subject = 'Your Property Enquiry Has Been Accepted'

            else:
                email_message = (
                    f'Hello {rental_request.customer.username},\n\n'
                    f'Your enquiry for {rental_request.property.title} '
                    f'has been rejected by the property poster.\n\n'
                    'You can continue exploring other properties '
                    'on Angan Properties.\n\n'
                    'Angan Properties Team'
                )
                email_subject = 'Your Property Enquiry Update'

            send_mail(
                subject=email_subject,
                message=email_message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[rental_request.customer.email],
                fail_silently=True,
            )

        serializer = RentalRequestSerializer(rental_request)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )



# ==========================================
# ADD PROPERTY TO FAVOURITES
# ==========================================

class FavouriteCreateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        property_id = request.data.get('property')
        property_obj = get_object_or_404(Property, pk=property_id)

        existing_favourite = Favourite.objects.filter(
            user=request.user,
            property=property_obj
        ).exists()

        if existing_favourite:
            return Response(
                {'error': 'This property is already in your favourites.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        favourite = Favourite.objects.create(
            user=request.user,
            property=property_obj
        )

        serializer = FavouriteSerializer(favourite)

        return Response(serializer.data, status=status.HTTP_201_CREATED)


# ==========================================
# VIEW USER'S FAVOURITES
# ==========================================

class FavouriteListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        favourites = Favourite.objects.filter(
            user=request.user
        ).select_related(
            'property', 'user'
        ).order_by('-created_at')

        serializer = FavouriteSerializer(favourites, many=True)

        return Response(serializer.data)


# ==========================================
# REMOVE PROPERTY FROM FAVOURITES
# ==========================================

class FavouriteDeleteAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request, favourite_id):

        favourite = get_object_or_404(
            Favourite,
            pk=favourite_id,
            user=request.user
        )

        favourite.delete()

        return Response(
            {'message': 'Property removed from favourites successfully.'},
            status=status.HTTP_200_OK
        )


# ==========================================
# VIEW AND CREATE PROPERTY REVIEWS
# ==========================================

class PropertyReviewListCreateAPIView(APIView):

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAuthenticated()]
        return [AllowAny()]

    def get(self, request, property_id):

        property_obj = get_object_or_404(Property, pk=property_id)

        reviews = PropertyReview.objects.filter(
            property=property_obj
        ).select_related('user')

        serializer = PropertyReviewSerializer(reviews, many=True)

        return Response(serializer.data)

    def post(self, request, property_id):

        property_obj = get_object_or_404(Property, pk=property_id)

        if property_obj.owner_id == request.user.id:
            return Response(
                {'error': 'You cannot review your own property.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        existing_review = PropertyReview.objects.filter(
            user=request.user,
            property=property_obj
        ).exists()

        if existing_review:
            return Response(
                {'error': 'You have already reviewed this property.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = PropertyReviewSerializer(data=request.data)

        if serializer.is_valid():
            serializer.save(
                user=request.user,
                property=property_obj
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


# ==========================================
# EDIT AND DELETE OWN PROPERTY REVIEW
# ==========================================

class PropertyReviewDetailAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get_review(self, review_id, property_id, user):
        return get_object_or_404(
            PropertyReview,
            pk=review_id,
            property_id=property_id,
            user=user
        )

    def patch(self, request, property_id, review_id):

        review = self.get_review(review_id, property_id, request.user)

        serializer = PropertyReviewSerializer(
            review,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, property_id, review_id):

        review = self.get_review(review_id, property_id, request.user)
        review.delete()

        return Response(
            {'message': 'Review deleted successfully.'},
            status=status.HTTP_200_OK
        )


# ==========================================
# PROPERTY RATING SUMMARY
# ==========================================

class PropertyReviewSummaryAPIView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, property_id):

        property_obj = get_object_or_404(Property, pk=property_id)

        summary = PropertyReview.objects.filter(
            property=property_obj
        ).aggregate(
            average_rating=Avg('rating'),
            total_reviews=Count('id')
        )

        return Response({
            'average_rating': round(summary['average_rating'] or 0, 1),
            'total_reviews': summary['total_reviews']
        })



# ==========================================
# RENTAL ENQUIRY MESSAGING
# ==========================================

class RentalMessageListCreateAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get_rental_request(self, request_id, user):

        rental_request = get_object_or_404(
            RentalRequest.objects.select_related(
                'customer',
                'property',
                'property__owner'
            ),
            pk=request_id
        )

        # Only the customer and property owner can access messages.
        if (
            rental_request.customer_id != user.id and
            rental_request.property.owner_id != user.id
        ):
            return None

        return rental_request

    # VIEW CONVERSATION
    def get(self, request, request_id):

        rental_request = self.get_rental_request(
            request_id,
            request.user
        )

        if rental_request is None:
            return Response(
                {'error': 'You are not allowed to access this conversation.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Mark messages from the other participant as read.
        RentalMessage.objects.filter(
            rental_request=rental_request,
            is_read=False
        ).exclude(
            sender=request.user
        ).update(is_read=True)

        # Mark unread message notifications for this conversation as read.
        Notification.objects.filter(
            recipient=request.user,
            rental_request=rental_request,
            notification_type='new_message',
            is_read=False
        ).update(is_read=True)

        messages = RentalMessage.objects.filter(
            rental_request=rental_request
        ).select_related(
            'sender'
        ).order_by('created_at')

        serializer = RentalMessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)

    # SEND MESSAGE
    def post(self, request, request_id):

        rental_request = self.get_rental_request(
            request_id,
            request.user
        )

        if rental_request is None:
            return Response(
                {'error': 'You are not allowed to send messages in this conversation.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = RentalMessageSerializer(
            data={
                **request.data,
                'rental_request': rental_request.id
            }
        )

        if serializer.is_valid():

            rental_message = serializer.save(
                rental_request=rental_request,
                sender=request.user
            )

            # Identify the other customer in the conversation.
            if rental_request.customer_id == request.user.id:
                recipient = rental_request.property.owner
            else:
                recipient = rental_request.customer

            Notification.objects.create(
                recipient=recipient,
                sender=request.user,
                rental_request=rental_request,
                notification_type='new_message',
                title='New Enquiry Message',
                message=(
                    f'{request.user.username} sent you a new message '
                    f'about {rental_request.property.title}.'
                )
            )

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )



# ==========================================
# CUSTOMER NOTIFICATIONS
# ==========================================

class NotificationListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        notifications = Notification.objects.filter(
            recipient=request.user
        ).select_related(
            'sender',
            'rental_request'
        )

        serializer = NotificationSerializer(
            notifications,
            many=True
        )

        unread_count = notifications.filter(
            is_read=False
        ).count()

        return Response({
            'notifications': serializer.data,
            'unread_count': unread_count
        })


# ==========================================
# MARK SINGLE NOTIFICATION AS READ
# ==========================================

class NotificationMarkReadAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, notification_id):

        notification = get_object_or_404(
            Notification,
            pk=notification_id,
            recipient=request.user
        )

        notification.is_read = True
        notification.save(update_fields=['is_read'])

        return Response({
            'message': 'Notification marked as read.'
        })


# ==========================================
# MARK ALL NOTIFICATIONS AS READ
# ==========================================

class NotificationMarkAllReadAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request):

        Notification.objects.filter(
            recipient=request.user,
            is_read=False
        ).update(is_read=True)

        return Response({
            'message': 'All notifications marked as read.'
        })
