/**
 * Form validation utilities for the Requisition App
 */

export const ValidationRules = {
  // Date validation
  isDateInFuture: (date) => {
    const selected = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selected >= today;
  },

  // Time validation - end must be after start
  isEndTimeAfterStart: (startTime, endTime) => {
    if (!startTime || !endTime) return true; // Skip if either is empty
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    const startTotalMins = startHour * 60 + startMin;
    const endTotalMins = endHour * 60 + endMin;
    return endTotalMins > startTotalMins;
  },

  // String length
  maxLength: (value, max) => !value || value.length <= max,
  minLength: (value, min) => !value || value.length >= min,

  // Email validation
  isValidEmail: (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),

  // Required field
  isRequired: (value) => {
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return !!value;
  },

  // At least one checkbox selected
  hasAtLeastOne: (array) => Array.isArray(array) && array.length > 0,

  // Number validation
  isPositive: (value) => value > 0,
  isNonNegative: (value) => value >= 0,
};

/**
 * Validate NewEvent form
 * Returns object with field names as keys and error messages as values
 */
export const validateNewEventForm = (formData) => {
  const errors = {};

  // Event name
  if (!ValidationRules.isRequired(formData.eventName)) {
    errors.eventName = 'Event name is required';
  } else if (!ValidationRules.maxLength(formData.eventName, 100)) {
    errors.eventName = 'Event name must be 100 characters or fewer';
  }

  // Date
  if (!ValidationRules.isRequired(formData.date)) {
    errors.date = 'Event date is required';
  } else if (!ValidationRules.isDateInFuture(formData.date)) {
    errors.date = 'Event date must be in the future';
  }

  // Start time
  if (!ValidationRules.isRequired(formData.startTime)) {
    errors.startTime = 'Start time is required';
  }

  // End time
  if (!ValidationRules.isRequired(formData.endTime)) {
    errors.endTime = 'End time is required';
  } else if (formData.startTime && !ValidationRules.isEndTimeAfterStart(formData.startTime, formData.endTime)) {
    errors.endTime = 'End time must be after start time';
  }

  // At least one venue
  if (!ValidationRules.hasAtLeastOne(formData.venues)) {
    errors.venues = 'Please select at least one venue';
  }

  // Concept
  if (!ValidationRules.isRequired(formData.conceptNote)) {
    errors.conceptNote = 'Event concept is required';
  } else if (!ValidationRules.maxLength(formData.conceptNote, 500)) {
    errors.conceptNote = 'Concept must be 500 characters or fewer';
  }

  // Event type
  if (!ValidationRules.isRequired(formData.eventType)) {
    errors.eventType = 'Please choose Internal or External event type';
  }

  // Business rules: booking window (duplicate of backend rule for early feedback)
  if (ValidationRules.isRequired(formData.date) && ValidationRules.isRequired(formData.startTime) && formData.eventType) {
    try {
      const start = new Date(`${formData.date}T${formData.startTime}`);
      if (!Number.isNaN(start.getTime())) {
        const now = new Date();
        const eventType = String(formData.eventType).toUpperCase();
        const minMs = eventType === 'EXTERNAL' ? 7 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
        if (now.getTime() > start.getTime() - minMs) {
          errors.date = eventType === 'EXTERNAL'
            ? 'External events must be booked at least 7 days in advance'
            : 'Internal events must be booked at least 12 hours in advance';
        }
      }
    } catch {
      // fallback to backend validation if date parsing fails
    }
  }

  // Expected attendees
  if (formData.expectedAttendees < 0) {
    errors.expectedAttendees = 'Expected attendees must be 0 or more';
  }

  return errors;
};

/**
 * Validate ERCForm per step
 * Returns object with field names as keys and error messages as values
 */
export const validateERCFormStep = (step, formData) => {
  const errors = {};

  switch (step) {
    case 1: // Event Setup
      // Concept is optional during ERC, but if provided should be valid length
      if (formData.concept && !ValidationRules.maxLength(formData.concept, 500)) {
        errors.concept = 'Concept must be 500 characters or fewer';
      }
      // At least one type of furniture or signage
      if (formData.registrationTables === 0 && formData.podiums === 0 &&
          formData.extraChairs === 0 && !formData.directionalSignage && !formData.backdropStandee) {
        errors.step1 = 'Please select at least one item for Event Setup';
      }
      break;

    case 2: // AV & IT
      if (formData.cordlessMics === 0 && formData.lapelMics === 0 &&
          !formData.podiumMic && !formData.projectorScreen && !formData.adapters &&
          !formData.clicker && !formData.audioRecording && !formData.videoStreaming &&
          !formData.wifiGuest && formData.extensionStrips === 0) {
        errors.step2 = 'Please select at least one AV/IT item';
      }
      break;

    case 3: // Food & Beverage
      // Validate meal setup if any meal type is selected
      const mealsSelected = Object.values(formData.mealTypes).some(m => m);
      if (mealsSelected && formData.vegCount === 0 && formData.nonVegCount === 0) {
        errors.mealCounts = 'Please specify veg and non-veg counts';
      }
      break;

    case 4: // Manpower
      if (!ValidationRules.isNonNegative(formData.eventExecutiveCount)) {
        errors.eventExecutiveCount = 'Event executive count cannot be negative';
      }
      break;

    case 5: // Hospitality
      // Step 5 has minimal required fields
      break;

    default:
      break;
  }

  return errors;
};

/**
 * Get user-friendly error message for a field
 */
export const getErrorMessage = (fieldName, value, rules) => {
  return errors[fieldName] || null;
};
