# Visual product tour | beta.6

These screenshots were captured from the real beta.6 web source built and run locally against an isolated in-memory MongoDB replica set and synthetic fixtures on January 1, 2027. The manual-classification flag matches production. Desktop viewport 1440 × 900 and mobile viewport 390 × 844; images optimized for the repository. No production credentials, resident records or SOS were used. Synthetic names, events and complaint records illustrate workflows. Directory content and survey coordinates are fixture examples, not field verifications.

## Web gallery

### English public landing page

![English public landing page](assets/screenshots/web/landing.png)

### Login form (empty)

![Login form (empty)](assets/screenshots/web/login.png)

### Registration form (empty)

![Registration form (empty)](assets/screenshots/web/registration.png)

### Authenticated citizen home with synthetic identity

![Authenticated citizen home with synthetic identity](assets/screenshots/web/citizen-home.png)

### Report photo or proceed without a photo; CNN notice

![Report photo or proceed without a photo; CNN notice](assets/screenshots/web/complaint-submit.png)

### Seven manual complaint categories

![Seven manual complaint categories](assets/screenshots/web/manual-categories.png)

### Synthetic complaint status and water-supply reporting

![Synthetic complaint status and water-supply reporting](assets/screenshots/web/complaint-tracking.png)

### Synthetic notification list

![Synthetic notification list](assets/screenshots/web/notifications.png)

### Emergency directory and helplines

![Emergency directory and helplines](assets/screenshots/web/emergency.png)

### SOS ready screen, without initiating an alert

![SOS ready screen, without initiating an alert](assets/screenshots/web/sos-ready.png)

### Sahayak entry screen (no simulated response presented as genuine inference)

![Sahayak entry screen (no simulated response presented as genuine inference)](assets/screenshots/web/sahayak.png)

### Cyber Centre input and official reporting guidance

![Cyber Centre input and official reporting guidance](assets/screenshots/web/cyber-centre.png)

### Administrator overview with isolated synthetic counts

![Administrator overview with isolated synthetic counts](assets/screenshots/web/admin-dashboard.png)

### Administrator complaint queue

![Administrator complaint queue](assets/screenshots/web/admin-complaints.png)

### Jurisdiction-scoped authority dashboard

![Jurisdiction-scoped authority dashboard](assets/screenshots/web/authority-dashboard.png)

### Synthetic SOC event grouping

![Synthetic SOC event grouping](assets/screenshots/web/security-operations.png)

### Aerial infrastructure planner, synthetic area inputs

![Aerial infrastructure planner, synthetic area inputs](assets/screenshots/web/aerial-monitoring.png)

### MFA enrollment entry without credentials or secrets

![MFA enrollment entry without credentials or secrets](assets/screenshots/web/staff-mfa.png)

### Hindi responsive website at a mobile viewport

![Hindi responsive website at a mobile viewport](assets/screenshots/web/hindi-mobile.png)

### Computed aerial survey plan (synthetic area)

![Estimated survey plan with synthetic coverage lines](assets/screenshots/web/aerial-estimate.png)

### Satellite environmental sample comparison

![Synthetic sample NDVI and NDWI changes with cloud fractions](assets/screenshots/web/satellite-sample.png)

## Native Android

The released APK (version code 10006) was independently hash-verified directly on the physical Samsung Galaxy S25. The production app was signed into the owner's account, so for documentation a temporary separate debug application ID was built from the same beta.6 source and connected only to the local isolated demo backend with mock mode disabled. All gallery screens are genuine device captures with synthetic users and complaints. The production installation and account were preserved. The temporary application and its USB port mappings were removed after capture.

Android images crop only the system status and navigation bars for privacy and consistent framing. Light and dark appearance are both represented; no production user details, credentials, MFA secrets or precise device location appear. MFA is shown at the enrollment entry, before any secret is generated.

- [Download the signed APK and checksum](https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6)
- [Android release notes](../apps/mobile/docs/RELEASE_NOTES.md)
- [Production acceptance evidence](production-cutover/outcome.md)

### Android gallery

<table>
  <tr>
    <td width="25%" valign="top"><img src="assets/screenshots/android/welcome.png" alt="Bilingual language selection"><br>Bilingual language selection</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/guest-home.png" alt="Guest home"><br>Guest home</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/login.png" alt="Empty login form"><br>Empty login form</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/registration.png" alt="Empty registration form"><br>Empty registration form</td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%" valign="top"><img src="assets/screenshots/android/citizen-home.png" alt="Synthetic citizen home"><br>Synthetic citizen home</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/complaint-submit.png" alt="Photo step and manual classification notice"><br>Photo step and manual classification notice</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/manual-categories.png" alt="Manual water-supply category selected"><br>Manual water-supply category selected</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/complaint-tracking.png" alt="Synthetic complaint tracking"><br>Synthetic complaint tracking</td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%" valign="top"><img src="assets/screenshots/android/notifications.png" alt="Synthetic notifications"><br>Synthetic notifications</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/sahayak.png" alt="Sahayak entry screen"><br>Sahayak entry screen</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/cyber-centre.png" alt="Cyber Suraksha Centre"><br>Cyber Suraksha Centre</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/hindi-home.png" alt="Hindi citizen dashboard"><br>Hindi citizen dashboard</td>
  </tr>
</table>

<table>
  <tr>
    <td width="25%" valign="top"><img src="assets/screenshots/android/staff-dashboard.png" alt="Synthetic admin dashboard"><br>Synthetic admin dashboard</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/security-operations.png" alt="Synthetic SOC events"><br>Synthetic SOC events</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/aerial-monitoring.png" alt="Aerial monitoring and simulation notice"><br>Aerial monitoring and simulation notice</td>
    <td width="25%" valign="top"><img src="assets/screenshots/android/staff-mfa.png" alt="MFA enrollment form with no secrets"><br>MFA enrollment form with no secrets</td>
  </tr>
</table>
