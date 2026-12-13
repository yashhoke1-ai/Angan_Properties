
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def copy_customer_profiles(apps, schema_editor):
    OwnerProfile = apps.get_model('accounts', 'OwnerProfile')
    TenantProfile = apps.get_model('accounts', 'TenantProfile')
    CustomerProfile = apps.get_model('accounts', 'CustomerProfile')

    db_alias = schema_editor.connection.alias

    users = set(
        OwnerProfile.objects.using(db_alias).values_list('user_id', flat=True)
    )

    users.update(
        TenantProfile.objects.using(db_alias).values_list('user_id', flat=True)
    )

    for user_id in users:
        owner_profile = (
            OwnerProfile.objects.using(db_alias)
            .filter(user_id=user_id)
            .first()
        )

        tenant_profile = (
            TenantProfile.objects.using(db_alias)
            .filter(user_id=user_id)
            .first()
        )

        phone = ''
        address = ''
        profile_photo = ''

        if owner_profile:
            phone = owner_profile.phone
            address = owner_profile.address
            profile_photo = owner_profile.profile_photo

        if tenant_profile:
            phone = phone or tenant_profile.phone
            address = address or tenant_profile.address

        CustomerProfile.objects.using(db_alias).get_or_create(
            user_id=user_id,
            defaults={
                'phone': phone,
                'address': address,
                'profile_photo': profile_photo,
            }
        )


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_ownerprofile_profile_photo'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='CustomerProfile',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('phone', models.CharField(blank=True, max_length=15)),
                ('address', models.TextField(blank=True)),
                ('profile_photo', models.ImageField(blank=True, null=True, upload_to='profile_photos/')),
                ('user', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='customer_profile', to=settings.AUTH_USER_MODEL)),
            ],
        ),
        migrations.RunPython(
            copy_customer_profiles,
            migrations.RunPython.noop,
        ),
    ]
