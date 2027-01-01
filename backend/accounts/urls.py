
from django.urls import path
from . import views

urlpatterns = [
    path(
        'health/',
        views.health_check,
        name='health-check'
    ),

    path(
        'csrf/',
        views.csrf_token,
        name='csrf-token'
    ),

    path(
        'register/',
        views.RegistrationAPIView.as_view(),
        name='register'
    ),

    path(
        'login/',
        views.LoginAPIView.as_view(),
        name='login'
    ),

    path(
        'logout/',
        views.LogoutAPIView.as_view(),
        name='logout'
    ),

    path(
        'me/',
        views.CurrentUserAPIView.as_view(),
        name='current-user'
    ),

    path(
        'profile-photo/',
        views.ProfilePhotoUploadAPIView.as_view(),
        name='profile-photo-upload'
    ),

    path(
        'customers/<int:user_id>/',
        views.PublicCustomerProfileAPIView.as_view(),
        name='public-customer-profile'
    ),


    path(
        'password-reset/',
        views.PasswordResetRequestAPIView.as_view(),
        name='password-reset'
    ),

    path(
        'password-reset-confirm/',
        views.PasswordResetConfirmAPIView.as_view(),
        name='password-reset-confirm'
    ),

    path(
    'account-settings/',
    views.AccountSettingsAPIView.as_view(),
    name='account-settings'
    ),


    path(
    'change-password/',
    views.ChangePasswordAPIView.as_view(),
    name='change-password'
    ),

     path(
     'delete-account/',
     views.DeleteAccountAPIView.as_view(),
     name='delete-account'
    ),

    path(
    'profile-photo/',
    views.ProfilePhotoUploadAPIView.as_view(),
    name='profile-photo-upload'
    ),
]
