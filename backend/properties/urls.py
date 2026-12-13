from django.urls import path
from .views import (
    PropertyListCreateAPIView,
    PropertyDetailAPIView,
    PropertyImageUploadAPIView,
    PropertyImageDeleteAPIView,
    MyPropertiesListAPIView,
)

urlpatterns = [
    path('', PropertyListCreateAPIView.as_view(), name='property-list-create'),

    path('<int:pk>/', PropertyDetailAPIView.as_view(), name='property-detail'),

    path(
        '<int:property_id>/images/',
        PropertyImageUploadAPIView.as_view(),
        name='property-image-upload'
    ),

    path(
        'images/<int:image_id>/delete/',
        PropertyImageDeleteAPIView.as_view(),
        name='property-image-delete'
    ),

    path(
        'my-properties/',
        MyPropertiesListAPIView.as_view(),
          name='my-properties-list'
    ),
]