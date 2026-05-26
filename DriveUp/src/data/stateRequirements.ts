import type { StateRequirement } from '../types';

export const STATE_REQUIREMENTS: Record<string, StateRequirement> = {
  AL: {
    stateCode: 'AL', stateName: 'Alabama',
    totalHoursRequired: 30, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  AK: {
    stateCode: 'AK', stateName: 'Alaska',
    totalHoursRequired: 40, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 14, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  AZ: {
    stateCode: 'AZ', stateName: 'Arizona',
    totalHoursRequired: 30, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  CA: {
    stateCode: 'CA', stateName: 'California',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15.5, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 18,
    additionalNotes: ['Must complete 6 hours behind-the-wheel with a licensed instructor'],
  },
  CO: {
    stateCode: 'CO', stateName: 'Colorado',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
  },
  CT: {
    stateCode: 'CT', stateName: 'Connecticut',
    totalHoursRequired: 40, nightHoursRequired: 0, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 16, licenseAgeYears: 16.5,
    holdingPeriodMonths: 6, supervisorMustBeAge: 20,
  },
  FL: {
    stateCode: 'FL', stateName: 'Florida',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
  },
  GA: {
    stateCode: 'GA', stateName: 'Georgia',
    totalHoursRequired: 40, nightHoursRequired: 6, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
  },
  IL: {
    stateCode: 'IL', stateName: 'Illinois',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 9, supervisorMustBeAge: 21,
  },
  NY: {
    stateCode: 'NY', stateName: 'New York',
    totalHoursRequired: 50, nightHoursRequired: 0, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 16, licenseAgeYears: 16.5,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
    additionalNotes: ['5 hours of pre-licensing course required'],
  },
  NJ: {
    stateCode: 'NJ', stateName: 'New Jersey',
    totalHoursRequired: 0, nightHoursRequired: 0, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 16, licenseAgeYears: 17,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
    additionalNotes: ['Must be 17 to apply for basic license; 1 year holding period'],
  },
  TX: {
    stateCode: 'TX', stateName: 'Texas',
    totalHoursRequired: 30, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  WA: {
    stateCode: 'WA', stateName: 'Washington',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 25,
    additionalNotes: ['Supervisor must be 25 or older'],
  },
  OR: {
    stateCode: 'OR', stateName: 'Oregon',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  PA: {
    stateCode: 'PA', stateName: 'Pennsylvania',
    totalHoursRequired: 65, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 16, licenseAgeYears: 16.5,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  OH: {
    stateCode: 'OH', stateName: 'Ohio',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15.5, licenseAgeYears: 16,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
  MI: {
    stateCode: 'MI', stateName: 'Michigan',
    totalHoursRequired: 50, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 14.75, licenseAgeYears: 16,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
  },
  NC: {
    stateCode: 'NC', stateName: 'North Carolina',
    totalHoursRequired: 60, nightHoursRequired: 10, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15, licenseAgeYears: 16,
    holdingPeriodMonths: 12, supervisorMustBeAge: 21,
  },
  VA: {
    stateCode: 'VA', stateName: 'Virginia',
    totalHoursRequired: 45, nightHoursRequired: 15, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 15.5, licenseAgeYears: 16,
    holdingPeriodMonths: 9, supervisorMustBeAge: 21,
  },
  MA: {
    stateCode: 'MA', stateName: 'Massachusetts',
    totalHoursRequired: 40, nightHoursRequired: 0, weatherHoursRequired: 0,
    minimumSessions: 0, permitAgeYears: 16, licenseAgeYears: 16.5,
    holdingPeriodMonths: 6, supervisorMustBeAge: 21,
  },
};

export const US_STATES = Object.values(STATE_REQUIREMENTS).map(s => ({
  code: s.stateCode,
  name: s.stateName,
})).sort((a, b) => a.name.localeCompare(b.name));

export function getStateRequirement(stateCode: string): StateRequirement | undefined {
  return STATE_REQUIREMENTS[stateCode.toUpperCase()];
}
