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

## Setup

Detailed setup instructions and screenshots are being prepared.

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