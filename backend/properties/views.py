
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from .models import Property, PropertyImage
from .serializers import PropertySerializer, PropertyImageSerializer
from .permissions import IsPropertyPosterOrAdmin



class  MyPropertiesListAPIView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        properties = Property.objects.filter(
            owner=request.user
        ).select_related('owner').prefetch_related('images')

        serializer = PropertySerializer(
            properties,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)



class PropertyListCreateAPIView(APIView):

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsPropertyPosterOrAdmin()]
        return [AllowAny()]

    def get(self, request):

        properties = Property.objects.filter(
            is_available=True
        ).select_related('owner').prefetch_related('images')

        serializer = PropertySerializer(
            properties,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)

    def post(self, request):

        serializer = PropertySerializer(
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save(owner=request.user)

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class PropertyDetailAPIView(APIView):

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsPropertyPosterOrAdmin()]
        return [AllowAny()]

    def get_object(self, pk):

        return get_object_or_404(
            Property.objects.select_related('owner').prefetch_related('images'),
            pk=pk
        )

    def get(self, request, pk):

        property_obj = self.get_object(pk)

        serializer = PropertySerializer(
            property_obj,
            context={'request': request}
        )

        return Response(serializer.data)

    def put(self, request, pk):

        property_obj = self.get_object(pk)

        if not request.user.is_superuser and property_obj.owner_id != request.user.id:
            return Response(
                {'error': 'You can only update your own properties.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = PropertySerializer(
            property_obj,
            data=request.data,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request, pk):

        property_obj = self.get_object(pk)

        if not request.user.is_superuser and property_obj.owner_id != request.user.id:
            return Response(
                {'error': 'You can only update your own properties.'},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = PropertySerializer(
            property_obj,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save()

            return Response(serializer.data)

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def delete(self, request, pk):

        property_obj = self.get_object(pk)

        if not request.user.is_superuser and property_obj.owner_id != request.user.id:
            return Response(
                {'error': 'You can only delete your own properties.'},
                status=status.HTTP_403_FORBIDDEN
            )

        property_obj.delete()

        return Response(
            {'message': 'Property deleted successfully.'},
            status=status.HTTP_200_OK
        )


class PropertyImageUploadAPIView(APIView):

    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsPropertyPosterOrAdmin()]
        return [AllowAny()]

    def get(self, request, property_id):

        property_obj = get_object_or_404(
            Property,
            pk=property_id
        )

        images = PropertyImage.objects.filter(
            property=property_obj
        )

        serializer = PropertyImageSerializer(
            images,
            many=True,
            context={'request': request}
        )

        return Response(serializer.data)

    def post(self, request, property_id):

        property_obj = get_object_or_404(
            Property,
            pk=property_id
        )

        if not request.user.is_superuser and property_obj.owner_id != request.user.id:
            return Response(
                {'error': 'You can only upload images to your own properties.'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Accept multiple images using the "images" or "image" field.
        uploaded_files = request.FILES.getlist('images')

        if not uploaded_files:
            uploaded_files = request.FILES.getlist('image')

        if not uploaded_files:
            return Response(
                {'error': 'Please select at least one image.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        image_data = [
            {'image': uploaded_file}
            for uploaded_file in uploaded_files
        ]

        serializer = PropertyImageSerializer(
            data=image_data,
            many=True,
            context={'request': request}
        )

        if serializer.is_valid():
            serializer.save(property=property_obj)

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )


class PropertyImageDeleteAPIView(APIView):

    permission_classes = [IsPropertyPosterOrAdmin]

    def delete(self, request, image_id):

        image = get_object_or_404(
            PropertyImage.objects.select_related('property'),
            pk=image_id
        )

        if not request.user.is_superuser and image.property.owner_id != request.user.id:
            return Response(
                {'error': 'You can only delete images from your own properties.'},
                status=status.HTTP_403_FORBIDDEN
            )

        image.delete()

        return Response(
            {'message': 'Property image deleted successfully.'},
            status=status.HTTP_200_OK
        )
