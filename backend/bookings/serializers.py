
from rest_framework import serializers
from .models import (
    RentalRequest,
    Favourite,
    PropertyReview,
    RentalMessage,
    Notification
)


class RentalRequestSerializer(serializers.ModelSerializer):

    customer_username = serializers.CharField(
        source='customer.username',
        read_only=True
    )

    property_title = serializers.CharField(
        source='property.title',
        read_only=True
    )

    listing_type = serializers.CharField(
        source='property.listing_type',
        read_only=True
    )

    property_location = serializers.CharField(
        source='property.location',
        read_only=True
    )

    class Meta:
        model = RentalRequest
        fields = [
            'id',
            'customer',
            'customer_username',
            'property',
            'property_title',
            'listing_type',
            'property_location',
            'message',
            'status',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'status',
            'created_at',
            'updated_at'
        ]


class FavouriteSerializer(serializers.ModelSerializer):

    property_title = serializers.CharField(
        source='property.title',
        read_only=True
    )

    class Meta:
        model = Favourite
        fields = [
            'id',
            'user',
            'property',
            'property_title',
            'created_at'
        ]

        read_only_fields = ['created_at']


class PropertyReviewSerializer(serializers.ModelSerializer):
    user = serializers.ReadOnlyField(source='user.username')
    user_id = serializers.ReadOnlyField(source='user.id')
    verified = serializers.SerializerMethodField()

    class Meta:
        model = PropertyReview
        fields = [
            'id',
            'user',
            'user_id',
            'property',
            'rating',
            'comment',
            'verified',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'user',
            'user_id',
            'property',
            'verified',
            'created_at',
            'updated_at'
        ]

    def get_verified(self, obj):
        return obj.user.rental_requests.filter(
            property=obj.property
        ).exists()

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5 stars."
            )
        return value


class RentalMessageSerializer(serializers.ModelSerializer):

    sender_username = serializers.CharField(
        source='sender.username',
        read_only=True
    )

    class Meta:
        model = RentalMessage
        fields = [
            'id',
            'rental_request',
            'sender',
            'sender_username',
            'message',
            'is_read',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'sender',
            'sender_username',
            'is_read',
            'created_at'
        ]

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Message cannot be empty."
            )
        return value


class NotificationSerializer(serializers.ModelSerializer):

    sender_username = serializers.CharField(
        source='sender.username',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Notification
        fields = [
            'id',
            'recipient',
            'sender',
            'sender_username',
            'rental_request',
            'notification_type',
            'title',
            'message',
            'is_read',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'recipient',
            'sender',
            'sender_username',
            'rental_request',
            'notification_type',
            'title',
            'message',
            'created_at'
        ]
