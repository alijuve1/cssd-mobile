let currentUserProfile = null;
let pendingNotificationData = null;
let phccWorkContext = null;

export function setCurrentUserProfile(userProfile) {
  currentUserProfile = userProfile || null;
}

export function getCurrentUserProfile() {
  return currentUserProfile;
}

export function setPendingNotificationData(data) {
  pendingNotificationData = data || null;
}

export function takePendingNotificationData() {
  const data = pendingNotificationData;
  pendingNotificationData = null;
  return data;
}

export function setPhccWorkContext(context) {
  phccWorkContext = context || null;
}

export function getPhccWorkContext() {
  return phccWorkContext;
}

export function clearPhccWorkContext() {
  phccWorkContext = null;
}
