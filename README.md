# CSSD Tracking — Mobile App

A React Native and Expo mobile prototype for tracking medical
instrument requests between CSSD, hospital departments, and
primary healthcare centres.

## Features

- User login
- Instrument request creation
- Request status and details
- Notifications

## Technologies

React Native, JavaScript, and Expo, connected to a PHP/MySQL backend.

## Project status

Personal academic prototype demonstrated with a local development
backend. Not deployed for clinical use.

Selected components were submitted as an individual Computer
Science graduation project.

## Configuration

- Set NGROK_BASE in apiConfig.js to your backend address.
- The PHP backend and MySQL database must be configured separately.
- app.json references google-services.json. This file is excluded;
  supply your own compatible Firebase configuration for builds
  that require it.

## Setup and Android Builds

The working demonstration uses an installed Android APK.

### Requirements

- Node.js and npm compatible with Expo SDK 54
- An Expo account and EAS CLI
- A configured PHP/MySQL backend reachable from the phone
- Your own Firebase configuration where required by app.json

### Configuration

1. Install dependencies with `npm ci`.
2. Set NGROK_BASE in apiConfig.js to your backend address.
3. Check that API_BASE points to the correct PHP backend directory.
4. Configure your own Expo/EAS project instead of using the
   original projectId in app.json.
5. Supply your own compatible google-services.json.

### Android preview build

After completing configuration and signing in to EAS, run:

```bash
eas build --platform android --profile preview
```

Install the resulting APK on an Android device.

The APK does not require an Expo development server, but it
still needs access to the PHP backend.

### Verification status

The original application has been demonstrated successfully.
A fresh installation and build from this portfolio copy have
not yet been verified.

## Author

Ali Alsubaie
## Screenshots

Screenshots use demonstration data.

### Login
<img src="screenshots/login.jpeg" alt="Mobile login" width="300">

### Request list
<img src="screenshots/requests.jpeg" alt="Requests and workflow controls" width="300">

### Request details
<img src="screenshots/request-details.jpeg" alt="Request details and history" width="300">

### Create a PHCC request
<img src="screenshots/create-phcc-request.jpeg" alt="PHCC request form" width="300">

### Request options
<img src="screenshots/request-form-options.jpeg" alt="Priority and submission options" width="300">

### Submitted PHCC request
<img src="screenshots/phcc-request-submitted.jpeg" alt="Submitted request and status history" width="300">

## Web Application and Backend

[View the PHP website and backend](https://github.com/alijuve1/cssd-web)