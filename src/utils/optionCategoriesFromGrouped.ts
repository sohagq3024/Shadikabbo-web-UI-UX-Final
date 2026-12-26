import { callingCodeOptions, type RegistrationOptionCategories } from '../data/registrationOptions';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function buildOptionCategories(data: { grouped?: Record<string, any[]> } | undefined): Partial<RegistrationOptionCategories> | undefined {
    if (!data?.grouped) return undefined;
    const g = data.grouped;
    const toStr = (key: string) => {
      const arr = g[key];
      if (!arr) return undefined;
      return arr.filter((o: any) => o.isActive).sort((a: any, b: any) => a.sortOrder - b.sortOrder).map((o: any) => o.label);
    };

    const toGrouped = (key: string) => {
      const arr = g[key];
      if (!arr) return undefined;
      const map = new Map<string, string[]>();
      arr.filter((o: any) => o.isActive).sort((a: any, b: any) => a.sortOrder - b.sortOrder).forEach((o: any) => {
        const group = o.groupKey || 'Other';
        if (!map.has(group)) map.set(group, []);
        map.get(group)!.push(o.label);
      });
      return Array.from(map.entries()).map(([group, options]) => ({ group, options }));
    };

    const callingCodes = g['phone_country_code']
      ? callingCodeOptions(g['phone_country_code'].filter((option: any) => option.isActive).sort((a: any, b: any) => a.sortOrder - b.sortOrder))
      : undefined;

    const citiesByCountry = (() => {
      const arr = g['city'];
      if (!arr) return undefined;
      
      const isoToLabel = new Map<string, string>();
      if (g['country']) {
        g['country'].forEach((o: any) => {
          isoToLabel.set(String(o.value).toUpperCase(), o.label);
          isoToLabel.set(String(o.label).toUpperCase(), o.label);
        });
      }

      const getCountryLabel = (o: any) => {
        const raw = (o.metadata as any)?.country || o.groupKey || 'Other';
        return isoToLabel.get(String(raw).toUpperCase()) || raw;
      };

      const map = new Map<string, string[]>();
      arr.forEach((o: any) => {
        const country = getCountryLabel(o);
        if (!map.has(country)) map.set(country, []);
      });
      arr.filter((o: any) => o.isActive).sort((a: any, b: any) => a.sortOrder - b.sortOrder).forEach((o: any) => {
        const country = getCountryLabel(o);
        map.get(country)!.push(o.label);
      });
      return Object.fromEntries(map.entries());
    })();

    return {
      createdFor: toStr('created_for'),
      countries: toStr('country'),
      religions: toStr('religion'),
      countryCallingCodes: callingCodes,
      educationGroups: toGrouped('education'),
      professionGroups: toGrouped('profession'),
      jobTypes: toStr('job_type'),
      maritalStatuses: toStr('marital_status'),
      heights: toStr('height'),
      familyValues: toStr('family_values'),
      economicStatuses: toStr('economic_status'),
      partnerAges: toStr('partner_age'),
      partnerLocations: toStr('partner_location'),
      citiesByCountry,
    };
}
