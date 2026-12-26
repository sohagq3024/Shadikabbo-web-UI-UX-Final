import { ALL_WORLD_COUNTRIES, getCitiesForCountry } from '../data/locationData';
import { PROFESSION_GROUPS } from '../data/professionData';
import {
  COUNTRY_OPTIONS,
  EDUCATION_QUALIFICATION_GROUPS,
  type EducationOptionGroup,
  type RegistrationOptionCategories,
} from '../data/registrationOptions';
import type { SearchableSelectOption } from '../components/common/SearchableSelect';

export type ResolvedCategories = Omit<RegistrationOptionCategories, 'partnerAges' | 'partnerLocations'>;

const HEIGHTS = Array.from({ length: 20 }, (_, index) => {
  const totalInches = 58 + index;
  return `${Math.floor(totalInches / 12)}' ${totalInches % 12}" (${Math.round(totalInches * 2.54)} cm)`;
});

/** Single source of option lists for registration AND staff edit forms. */
export function resolveCategories(provided?: Partial<RegistrationOptionCategories>): ResolvedCategories {
  return {
    createdFor: provided?.createdFor || ['Self', 'Son', 'Daughter', 'Brother', 'Sister', 'Friend', 'Relative'],
    countries: provided?.countries || ALL_WORLD_COUNTRIES,
    countryCallingCodes: provided?.countryCallingCodes || COUNTRY_OPTIONS,
    educationGroups: provided?.educationGroups || EDUCATION_QUALIFICATION_GROUPS,
    professionGroups: provided?.professionGroups || PROFESSION_GROUPS,
    jobTypes: provided?.jobTypes || ['Private', 'Multinational', 'Government', 'Doctor', 'Engineer', 'Business', 'Freelance', 'Other'],
    maritalStatuses: provided?.maritalStatuses || ['Never Married', 'Divorced', 'Widowed', 'Separated'],
    heights: provided?.heights || HEIGHTS,
    familyValues: provided?.familyValues || ['Traditional', 'Moderate', 'Liberal', 'Religious'],
    economicStatuses: provided?.economicStatuses || ['Middle Class', 'Upper Middle Class', 'Affluent', 'High Net Worth'],
    citiesByCountry: provided?.citiesByCountry,
  };
}

export const flattenGroups = (groups: EducationOptionGroup[]): SearchableSelectOption[] =>
  groups.flatMap((group) => group.options.map((option) => ({ value: option, label: option, group: group.group })));
export const stringOptions = (values: string[]): SearchableSelectOption[] =>
  values.map((value) => ({ value, label: value }));
export const citiesFor = (cats: ResolvedCategories, country: string): string[] =>
  cats.citiesByCountry?.[country] || getCitiesForCountry(country);
