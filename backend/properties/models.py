from django.db import models
from django.contrib.auth.models import User



class Property(models.Model):

    LISTING_TYPES = [
        ('rent', 'For Rent'),
        ('sale', 'For Sale'),
    ]

    PROPERTY_TYPES = [
        ('apartment', 'Apartment'),
        ('house', 'House'),
        ('room', 'Room'),
        ('villa', 'Villa'),
        ('pg', 'PG'),
        ('plot', 'Plot'),
        ('commercial', 'Commercial'),
    ]

    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="properties"
    )

    title = models.CharField(max_length=200)
    description = models.TextField()
    location = models.CharField(max_length=255)

    latitude = models.DecimalField(
    max_digits=9,
    decimal_places=6,
    null=True,
    blank=True
    )

    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True
    )

    listing_type = models.CharField(
        max_length=10,
        choices=LISTING_TYPES,
        default='rent'
    )

    rent = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )

    sale_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True
    )

    property_type = models.CharField(
        max_length=20,
        choices=PROPERTY_TYPES
    )

    bedrooms = models.PositiveIntegerField(default=1)
    bathrooms = models.PositiveIntegerField(default=1)
    area_sqft = models.PositiveIntegerField(default=0)

    is_available = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title



class PropertyImage(models.Model):

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="images"
    )

    image = models.ImageField(upload_to="properties/")

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Image - {self.property.title}"