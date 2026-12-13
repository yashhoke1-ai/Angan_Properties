
from django.urls import path

from .views import (
    RentalRequestCreateAPIView,
    MyEnquiriesListAPIView,
    ReceivedEnquiriesListAPIView,
    RentalRequestStatusUpdateAPIView,
    FavouriteCreateAPIView,
    FavouriteListAPIView,
    FavouriteDeleteAPIView,
    PropertyReviewListCreateAPIView,
    PropertyReviewDetailAPIView,
    PropertyReviewSummaryAPIView,
    RentalMessageListCreateAPIView,
    NotificationListAPIView,
    NotificationMarkReadAPIView,
    NotificationMarkAllReadAPIView,
)

urlpatterns = [
    # Property enquiries
    path(
        'rental-requests/',
        RentalRequestCreateAPIView.as_view(),
        name='rental-request-create'
    ),

    # Customer's sent enquiries
    path(
        'my-enquiries/',
         MyEnquiriesListAPIView.as_view(),
        name='my-enquiries'
    ),

    # Customer's received enquiries
    path(
        'received-enquiries/',
        ReceivedEnquiriesListAPIView.as_view(),
        name='received-enquiries'
    ),


    path(
        'rental-requests/<int:request_id>/status/',
        RentalRequestStatusUpdateAPIView.as_view(),
        name='rental-request-status-update'
    ),

    # Favourites
    path(
        'favourites/',
        FavouriteCreateAPIView.as_view(),
        name='favourite-create'
    ),

    path(
        'my-favourites/',
        FavouriteListAPIView.as_view(),
        name='my-favourites'
    ),

    path(
        'favourites/<int:favourite_id>/delete/',
        FavouriteDeleteAPIView.as_view(),
        name='favourite-delete'
    ),

    # Property reviews
    path(
        'properties/<int:property_id>/reviews/',
        PropertyReviewListCreateAPIView.as_view(),
        name='property-reviews'
    ),

    path(
        'properties/<int:property_id>/reviews/<int:review_id>/',
        PropertyReviewDetailAPIView.as_view(),
        name='property-review-detail'
    ),

    path(
        'properties/<int:property_id>/review-summary/',
        PropertyReviewSummaryAPIView.as_view(),
        name='property-review-summary'
    ),

    # Enquiry messages
    path(
        'rental-requests/<int:request_id>/messages/',
        RentalMessageListCreateAPIView.as_view(),
        name='rental-messages'
    ),

    # Customer notifications
    path(
        'notifications/',
        NotificationListAPIView.as_view(),
        name='notification-list'
    ),

    path(
        'notifications/<int:notification_id>/read/',
        NotificationMarkReadAPIView.as_view(),
        name='notification-mark-read'
    ),

    path(
        'notifications/mark-all-read/',
        NotificationMarkAllReadAPIView.as_view(),
        name='notification-mark-all-read'
    ),
]
