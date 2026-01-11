// Generate a unique session ID for popup hero view tracking
export const getSessionId = () => {
  const key = 'popup_hero_session_id';
  let sessionId = sessionStorage.getItem(key);

  if (!sessionId) {
    try {
      // Try using crypto.randomUUID() first (modern browsers)
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        sessionId = crypto.randomUUID();
      } else {
        // Fallback for older browsers
        sessionId = generateUUID();
      }
      sessionStorage.setItem(key, sessionId);
      console.log('Generated new session ID:', sessionId);
    } catch (error) {
      console.error('Error generating session ID:', error);
      // Ultimate fallback
      sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem(key, sessionId);
    }
  }

  return sessionId;
};

// Fallback UUID generator
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0,
      v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Track which popups have been viewed this session
const viewedPopupsKey = 'popup_hero_viewed';

export const hasViewedPopup = (popupId) => {
  const viewed = sessionStorage.getItem(viewedPopupsKey);
  if (!viewed) return false;
  const viewedList = JSON.parse(viewed);
  return viewedList.includes(popupId);
};

export const markPopupAsViewed = (popupId) => {
  try {
    const viewed = sessionStorage.getItem(viewedPopupsKey);
    const viewedList = viewed ? JSON.parse(viewed) : [];
    if (!viewedList.includes(popupId)) {
      viewedList.push(popupId);
      sessionStorage.setItem(viewedPopupsKey, JSON.stringify(viewedList));
      console.log(`Marked popup as viewed: ${popupId}`);
    }
  } catch (error) {
    console.error('Error marking popup as viewed:', error);
  }
};

export const hasViewedPopupOnce = (popupId) => {
  const key = `popup_${popupId}_viewed`;
  return localStorage.getItem(key) === 'true';
};

export const markPopupViewedOnce = (popupId) => {
  const key = `popup_${popupId}_viewed`;
  localStorage.setItem(key, 'true');
};
