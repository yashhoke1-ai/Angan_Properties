from rest_framework import serializers
from .models import Property, PropertyImage


class PropertyImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = PropertyImage
        fields = [
            'id',
            'image',
            'uploaded_at'
        ]
        read_only_fields = ['id', 
                            'property', 
                            'uploaded_at']


class PropertySerializer(serializers.ModelSerializer):

    images = PropertyImageSerializer(
        many=True,
        read_only=True
    )

    customer_username = serializers.CharField(
        source='owner.username',
        read_only=True
    )
    class Meta:
        model = Property
        fields = [
            'id',
            'owner',
            'customer_username',
            'title',
            'description',
            'location',
            'latitude',
            'longitude',
            'listing_type',
            'rent',
            'sale_price',
            'property_type',
            'bedrooms',
            'bathrooms',
            'area_sqft',
            'is_available',
            'images',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
                    'owner',
                    'created_at',
                    'updated_at'
                ]