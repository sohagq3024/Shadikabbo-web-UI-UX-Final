export interface CountryOption {
  id: string;
  code: string;
  dialCode: string;
  name: string;
}

/*
 * ISO 3166 alpha-2 codes and ITU-T E.164 calling prefixes.  A few shared
 * prefixes (for example +1 and +7) get a country suffix in `id` so a user can
 * select the correct flag while the submitted phone number still uses the
 * official dial code.
 */
const COUNTRY_DIAL_DATA: Array<[string, string, string]> = [
  ['bd', '+880', 'Bangladesh'], ['af', '+93', 'Afghanistan'], ['al', '+355', 'Albania'],
  ['dz', '+213', 'Algeria'], ['ad', '+376', 'Andorra'], ['ao', '+244', 'Angola'],
  ['ag', '+1', 'Antigua and Barbuda'], ['ar', '+54', 'Argentina'], ['am', '+374', 'Armenia'],
  ['au', '+61', 'Australia'], ['at', '+43', 'Austria'], ['az', '+994', 'Azerbaijan'],
  ['bs', '+1', 'Bahamas'], ['bh', '+973', 'Bahrain'], ['bb', '+1', 'Barbados'],
  ['by', '+375', 'Belarus'], ['be', '+32', 'Belgium'], ['bz', '+501', 'Belize'],
  ['bj', '+229', 'Benin'], ['bt', '+975', 'Bhutan'], ['bo', '+591', 'Bolivia'],
  ['ba', '+387', 'Bosnia and Herzegovina'], ['bw', '+267', 'Botswana'], ['br', '+55', 'Brazil'],
  ['bn', '+673', 'Brunei'], ['bg', '+359', 'Bulgaria'], ['bf', '+226', 'Burkina Faso'],
  ['bi', '+257', 'Burundi'], ['kh', '+855', 'Cambodia'], ['cm', '+237', 'Cameroon'],
  ['ca', '+1', 'Canada'], ['cv', '+238', 'Cabo Verde'], ['cf', '+236', 'Central African Republic'],
  ['td', '+235', 'Chad'], ['cl', '+56', 'Chile'], ['cn', '+86', 'China'],
  ['co', '+57', 'Colombia'], ['km', '+269', 'Comoros'], ['cg', '+242', 'Congo'],
  ['cd', '+243', 'Congo (Democratic Republic)'], ['cr', '+506', 'Costa Rica'], ['ci', '+225', 'Côte d’Ivoire'],
  ['hr', '+385', 'Croatia'], ['cu', '+53', 'Cuba'], ['cy', '+357', 'Cyprus'],
  ['cz', '+420', 'Czechia'], ['dk', '+45', 'Denmark'], ['dj', '+253', 'Djibouti'],
  ['dm', '+1', 'Dominica'], ['do', '+1', 'Dominican Republic'], ['ec', '+593', 'Ecuador'],
  ['eg', '+20', 'Egypt'], ['sv', '+503', 'El Salvador'], ['gq', '+240', 'Equatorial Guinea'],
  ['er', '+291', 'Eritrea'], ['ee', '+372', 'Estonia'], ['sz', '+268', 'Eswatini'],
  ['et', '+251', 'Ethiopia'], ['fj', '+679', 'Fiji'], ['fi', '+358', 'Finland'],
  ['fr', '+33', 'France'], ['ga', '+241', 'Gabon'], ['gm', '+220', 'Gambia'],
  ['ge', '+995', 'Georgia'], ['de', '+49', 'Germany'], ['gh', '+233', 'Ghana'],
  ['gr', '+30', 'Greece'], ['gd', '+1', 'Grenada'], ['gt', '+502', 'Guatemala'],
  ['gn', '+224', 'Guinea'], ['gw', '+245', 'Guinea-Bissau'], ['gy', '+592', 'Guyana'],
  ['ht', '+509', 'Haiti'], ['hn', '+504', 'Honduras'], ['hu', '+36', 'Hungary'],
  ['is', '+354', 'Iceland'], ['in', '+91', 'India'], ['id', '+62', 'Indonesia'],
  ['ir', '+98', 'Iran'], ['iq', '+964', 'Iraq'], ['ie', '+353', 'Ireland'],
  ['il', '+972', 'Israel'], ['it', '+39', 'Italy'], ['jm', '+1', 'Jamaica'],
  ['jp', '+81', 'Japan'], ['jo', '+962', 'Jordan'], ['kz', '+7', 'Kazakhstan'],
  ['ke', '+254', 'Kenya'], ['ki', '+686', 'Kiribati'], ['kw', '+965', 'Kuwait'],
  ['kg', '+996', 'Kyrgyzstan'], ['la', '+856', 'Laos'], ['lv', '+371', 'Latvia'],
  ['lb', '+961', 'Lebanon'], ['ls', '+266', 'Lesotho'], ['lr', '+231', 'Liberia'],
  ['ly', '+218', 'Libya'], ['li', '+423', 'Liechtenstein'], ['lt', '+370', 'Lithuania'],
  ['lu', '+352', 'Luxembourg'], ['mg', '+261', 'Madagascar'], ['mw', '+265', 'Malawi'],
  ['my', '+60', 'Malaysia'], ['mv', '+960', 'Maldives'], ['ml', '+223', 'Mali'],
  ['mt', '+356', 'Malta'], ['mh', '+692', 'Marshall Islands'], ['mr', '+222', 'Mauritania'],
  ['mu', '+230', 'Mauritius'], ['mx', '+52', 'Mexico'], ['fm', '+691', 'Micronesia'],
  ['md', '+373', 'Moldova'], ['mc', '+377', 'Monaco'], ['mn', '+976', 'Mongolia'],
  ['me', '+382', 'Montenegro'], ['ma', '+212', 'Morocco'], ['mz', '+258', 'Mozambique'],
  ['mm', '+95', 'Myanmar'], ['na', '+264', 'Namibia'], ['nr', '+674', 'Nauru'],
  ['np', '+977', 'Nepal'], ['nl', '+31', 'Netherlands'], ['nz', '+64', 'New Zealand'],
  ['ni', '+505', 'Nicaragua'], ['ne', '+227', 'Niger'], ['ng', '+234', 'Nigeria'],
  ['kp', '+850', 'North Korea'], ['mk', '+389', 'North Macedonia'], ['no', '+47', 'Norway'],
  ['om', '+968', 'Oman'], ['pk', '+92', 'Pakistan'], ['pw', '+680', 'Palau'],
  ['ps', '+970', 'Palestine'], ['pa', '+507', 'Panama'], ['pg', '+675', 'Papua New Guinea'],
  ['py', '+595', 'Paraguay'], ['pe', '+51', 'Peru'], ['ph', '+63', 'Philippines'],
  ['pl', '+48', 'Poland'], ['pt', '+351', 'Portugal'], ['qa', '+974', 'Qatar'],
  ['ro', '+40', 'Romania'], ['ru', '+7', 'Russia'], ['rw', '+250', 'Rwanda'],
  ['kn', '+1', 'Saint Kitts and Nevis'], ['lc', '+1', 'Saint Lucia'],
  ['vc', '+1', 'Saint Vincent and the Grenadines'], ['ws', '+685', 'Samoa'],
  ['sm', '+378', 'San Marino'], ['st', '+239', 'São Tomé and Príncipe'],
  ['sa', '+966', 'Saudi Arabia'], ['sn', '+221', 'Senegal'], ['rs', '+381', 'Serbia'],
  ['sc', '+248', 'Seychelles'], ['sl', '+232', 'Sierra Leone'], ['sg', '+65', 'Singapore'],
  ['sk', '+421', 'Slovakia'], ['si', '+386', 'Slovenia'], ['sb', '+677', 'Solomon Islands'],
  ['so', '+252', 'Somalia'], ['za', '+27', 'South Africa'], ['kr', '+82', 'South Korea'],
  ['ss', '+211', 'South Sudan'], ['es', '+34', 'Spain'], ['lk', '+94', 'Sri Lanka'],
  ['sd', '+249', 'Sudan'], ['sr', '+597', 'Suriname'], ['se', '+46', 'Sweden'],
  ['ch', '+41', 'Switzerland'], ['sy', '+963', 'Syria'], ['tw', '+886', 'Taiwan'],
  ['tj', '+992', 'Tajikistan'], ['tz', '+255', 'Tanzania'], ['th', '+66', 'Thailand'],
  ['tl', '+670', 'Timor-Leste'], ['tg', '+228', 'Togo'], ['to', '+676', 'Tonga'],
  ['tt', '+1', 'Trinidad and Tobago'], ['tn', '+216', 'Tunisia'], ['tr', '+90', 'Türkiye'],
  ['tm', '+993', 'Turkmenistan'], ['tv', '+688', 'Tuvalu'], ['ug', '+256', 'Uganda'],
  ['ua', '+380', 'Ukraine'], ['ae', '+971', 'United Arab Emirates'], ['gb', '+44', 'United Kingdom'],
  ['us', '+1', 'United States'], ['uy', '+598', 'Uruguay'], ['uz', '+998', 'Uzbekistan'],
  ['vu', '+678', 'Vanuatu'], ['va', '+379', 'Vatican City'], ['ve', '+58', 'Venezuela'],
  ['vn', '+84', 'Vietnam'], ['ye', '+967', 'Yemen'], ['zm', '+260', 'Zambia'],
  ['zw', '+263', 'Zimbabwe'],
];

const sharedDialCodeCounts = COUNTRY_DIAL_DATA.reduce<Record<string, number>>((counts, [, dialCode]) => {
  counts[dialCode] = (counts[dialCode] || 0) + 1;
  return counts;
}, {});

export const COUNTRY_OPTIONS: CountryOption[] = COUNTRY_DIAL_DATA.map(([code, dialCode, name]) => ({
  id: sharedDialCodeCounts[dialCode] > 1 ? `${dialCode}_${code.toUpperCase()}` : dialCode,
  code,
  dialCode,
  name,
}));

export function countryFlag(code: string): string {
  return /^[a-z]{2}$/i.test(code)
    ? String.fromCodePoint(...Array.from(code.toUpperCase(), (letter) => 127397 + letter.charCodeAt(0)))
    : '';
}

export function callingCodeOptions(rows: Array<{ value: string; label: string; metadata?: Record<string, unknown> | null }>): CountryOption[] {
  const bangladesh = COUNTRY_OPTIONS.find((country) => country.code === 'bd')!;
  const options = new Map<string, CountryOption>([[bangladesh.id, bangladesh]]);
  for (const row of rows) {
    const metadata = row.metadata || {};
    const codes = Array.isArray(metadata.countries) && metadata.countries.length
      ? metadata.countries : [metadata.iso2 || metadata.code || ''];
    for (const rawCode of codes) {
      const code = String(rawCode).toLowerCase();
      const known = COUNTRY_OPTIONS.find((country) => country.code === code);
      const country: CountryOption = {
        id: known?.dialCode === row.value ? known.id : `${row.value}_${code.toUpperCase()}`,
        code,
        dialCode: row.value,
        name: known?.name || row.label.replace(/^\+\d+\s*/, '').replace(/^\((.*)\)$/, '$1'),
      };
      if (code !== 'bd') options.set(country.id, country);
    }
  }
  return [...options.values()];
}

export function findCallingCountry(options: CountryOption[], id: string): CountryOption | undefined {
  return options.find((country) => country.id === id || `${country.dialCode}_${country.code.toUpperCase()}` === id);
}

export interface EducationOptionGroup {
  group: string;
  options: string[];
}

export interface RegistrationOptionCategories {
  createdFor: string[];
  countries: string[];
  religions?: string[];
  countryCallingCodes: CountryOption[];
  educationGroups: EducationOptionGroup[];
  professionGroups: EducationOptionGroup[];
  jobTypes: string[];
  maritalStatuses: string[];
  heights: string[];
  familyValues: string[];
  economicStatuses: string[];
  partnerAges: string[];
  partnerLocations: string[];
  citiesByCountry?: Record<string, string[]>;
}

export const EDUCATION_QUALIFICATION_GROUPS: EducationOptionGroup[] = [
  {
    group: 'Engineering & Technology',
    options: [
      'B.Sc. in Computer Science & Engineering (CSE)',
      'B.Sc. in Electrical & Electronic Engineering (EEE)',
      'B.Sc. in Civil Engineering (CE)',
      'B.Sc. in Mechanical Engineering (ME)',
      'B.Sc. in Textile Engineering',
      'B.Sc. in Architecture (B.Arch)',
      'B.Sc. in Industrial & Production Engineering (IPE)',
      'B.Sc. in Chemical / Petroleum Engineering',
      'B.Sc. in Aeronautical / Marine Engineering',
      'B.Sc. in Software Engineering / Information Technology (IT)',
      'M.Sc. in Computer Science / Engineering',
      'Diploma in Engineering / Polytechnic',
    ],
  },
  {
    group: 'Medical & Healthcare',
    options: [
      'MBBS (Doctor of Medicine)',
      'BDS (Bachelor of Dental Surgery)',
      'FCPS / MD / MS / MRCP / FRCS (Specialist Doctor)',
      'B.Pharm / M.Pharm (Pharmacy)',
      'B.Sc. / M.Sc. in Nursing',
      'Doctor of Physical Therapy (DPT) / Physiotherapy',
      'Master of Public Health (MPH)',
      'Diploma in Medical Faculty (DMF) / Medical Technology',
      'Doctor of Veterinary Medicine (DVM)',
    ],
  },
  {
    group: 'Business, Commerce & Finance',
    options: [
      'BBA (Bachelor of Business Administration)',
      'MBA (Master of Business Administration)',
      'B.Com / M.Com (Accounting / Finance / Marketing)',
      'Chartered Accountant (CA / ICAB / ACCA / CMA)',
      'CFA (Chartered Financial Analyst)',
      'B.Sc. / M.Sc. in Economics',
    ],
  },
  {
    group: 'Pure & Applied Sciences',
    options: [
      'B.Sc. (Hons) in Mathematics / Statistics',
      'B.Sc. (Hons) in Physics / Applied Physics',
      'B.Sc. (Hons) in Chemistry / Applied Chemistry',
      'B.Sc. (Hons) in Biochemistry / Biotechnology / Genetic Eng.',
      'B.Sc. (Hons) in Microbiology / Environmental Science',
      'B.Sc. (Hons) in Agriculture / Fisheries / Forestry',
      'M.Sc. in Pure / Applied Sciences',
    ],
  },
  {
    group: 'Law & Legal Studies',
    options: [
      'LL.B (Hons) - Bachelor of Laws',
      'LL.M - Master of Laws',
      'Bar-at-Law (Barrister-at-Law, UK)',
    ],
  },
  {
    group: 'Arts, Humanities & Social Sciences',
    options: [
      'B.A. (Hons) / M.A. in English Literature & Language',
      'B.A. (Hons) / M.A. in International Relations / Political Science',
      'B.A. (Hons) / M.A. in Journalism & Mass Communication',
      'B.A. (Hons) / M.A. in Economics / Development Studies',
      'B.A. (Hons) / M.A. in Public Administration / Governance',
      'B.A. (Hons) / M.A. in Sociology / Social Work / Anthropology',
      'B.A. (Hons) / M.A. in Bengali Literature / History / Philosophy',
      'Bachelor of Fine Arts (BFA) / Design',
    ],
  },
  {
    group: 'Doctorate & Post-Graduate Research',
    options: [
      'Ph.D. / Doctorate',
      'M.Phil (Master of Philosophy)',
      'Post-Doctoral Fellow / Researcher',
    ],
  },
  {
    group: 'Madrasah & Islamic Studies',
    options: [
      'Daura-e-Hadith (Masters Equivalent - Qawmi)',
      'Kamil (Masters Equivalent - Alia)',
      'Fazil (Bachelors Equivalent - Alia)',
      'Alim / Dakhil (Madrasah Education Board)',
      'B.A. / M.A. in Islamic Studies / Arabic',
      'Hafez-e-Quran / Mufti / Islamic Scholar',
    ],
  },
  {
    group: 'General Degree & Higher Secondary',
    options: [
      'Graduation / Degree Pass Course (B.A. / B.Sc. / B.Com)',
      'Masters / Post Graduation (General Degree)',
      'Higher Secondary Certificate (HSC / A Levels / 12th Pass)',
      'Secondary School Certificate (SSC / O Levels / 10th Pass)',
    ],
  },
  {
    group: 'Foreign & Overseas Degrees',
    options: [
      'Foreign Bachelor’s Degree (USA / UK / Canada / Australia / Europe)',
      'Foreign Master’s Degree (USA / UK / Canada / Australia / Europe)',
      'Foreign Ph.D. / Post-Graduation',
    ],
  },
  {
    group: 'Architecture, Design & Built Environment',
    options: [
      'Bachelor / Master of Architecture (B.Arch / M.Arch)',
      'Urban & Regional Planning',
      'Landscape Architecture',
      'Interior Architecture / Interior Design',
      'Graphic / Communication / UX Design',
      'Fashion Design / Textile Design',
      'Film, Theatre & Performing Arts',
    ],
  },
  {
    group: 'Education, Teaching & Early Years',
    options: [
      'Bachelor / Master of Education (B.Ed / M.Ed)',
      'Early Childhood Education / Montessori',
      'TESOL / TEFL / English Language Teaching',
      'Special Education / Inclusive Education',
      'Educational Leadership / Curriculum Studies',
    ],
  },
  {
    group: 'Public Health, Nutrition & Allied Health',
    options: [
      'Bachelor / Master of Public Health',
      'Nutrition & Dietetics',
      'Occupational Therapy',
      'Speech & Language Therapy',
      'Radiography / Medical Imaging',
      'Medical Laboratory Science',
      'Health Administration / Health Informatics',
    ],
  },
  {
    group: 'Professional & Vocational Qualifications',
    options: [
      'Project Management (PMP / PRINCE2)',
      'Professional HR (CIPD / SHRM)',
      'Supply Chain (CIPS / APICS)',
      'Digital Marketing / Google / Meta Certification',
      'Web / Cloud / Network Professional Certification',
      'Trade Certificate / Skilled Technical Diploma',
      'Hospitality, Culinary Arts & Tourism Diploma',
    ],
  },
  {
    group: 'Other Qualifications',
    options: [
      'Other Qualification (Specify below)',
    ],
  },
];
