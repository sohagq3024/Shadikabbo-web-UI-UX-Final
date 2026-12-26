import React, { useEffect, useState } from 'react';
import './profile-directory.css';
import { MatrimonialProfile, SiteSettings } from '../../types';
import { SearchableSelect, type SearchableSelectOption } from '../common/SearchableSelect';
import {
  Search,
  Filter,
  Grid,
  List,
  Heart,
  ShieldCheck,
  MapPin,
  Briefcase,
  GraduationCap,
  Eye,
  ArrowRight,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from 'lucide-react';

interface ProfileDiscoveryProps {
  profiles: MatrimonialProfile[];
  onSelectProfile: (profile: MatrimonialProfile) => void;
  onToggleShortlist: (profileId: string) => void;
  shortlistedIds: string[];
  initialGenderFilter?: string;
  initialCountryFilter?: string;
  initialSearchTerm?: string;
  initialMinAge?: number;
  initialMaxAge?: number;
  onSearchTermChange?: (value: string) => void;
  isHomePage?: boolean;
  isLoading?: boolean;
  onViewMore?: () => void;
  onHomeProfileAction?: () => void;
  siteSettings?: SiteSettings;
  filterOptions?: ProfileDirectoryFilterOptions;
  isStaffView?: boolean;
  directoryPage?: number;
  directoryPageSize?: number;
  directoryTotal?: number;
  onDirectoryPageChange?: (page: number) => void;
  onDirectoryPageSizeChange?: (pageSize: number) => void;
  onDirectoryFiltersChange?: (filters: {
    q?: string;
    gender?: string;
    country?: string;
    profession?: string;
    minAge?: string;
    maxAge?: string;
    height?: string;
    jobType?: string;
    qualification?: string;
    religion?: string;
    city?: string;
    permanentCountry?: string;
    permanentCity?: string;
    maritalStatus?: string;
    assignedScope?: string;
  }) => void;
}

export interface ProfileDirectoryFilterOptions {
  ages: number[];
  genders: string[];
  heights: string[];
  jobTypes: string[];
  professions: string[];
  qualifications: string[];
  religions: string[];
  presentCountries: string[];
  presentCities: string[];
  permanentCountries: string[];
  permanentCities: string[];
  maritalStatuses: string[];
}

const AGE_FILTER_OPTIONS = Array.from({ length: 83 }, (_, index) => String(index + 18));

export const ProfileDiscovery: React.FC<ProfileDiscoveryProps> = ({
  profiles,
  onSelectProfile,
  onToggleShortlist,
  shortlistedIds,
  initialGenderFilter,
  initialCountryFilter,
  initialSearchTerm,
  initialMinAge,
  initialMaxAge,
  onSearchTermChange,
  isHomePage = false,
  isLoading = false,
  onViewMore,
  onHomeProfileAction,
  siteSettings,
  filterOptions,
  isStaffView = false,
  directoryPage = 1,
  directoryPageSize = 12,
  directoryTotal = 0,
  onDirectoryPageChange,
  onDirectoryPageSizeChange,
  onDirectoryFiltersChange,
}) => {
  const [searchTerm, setSearchTerm] = useState(initialSearchTerm || '');
  const [appliedSearchTerm, setAppliedSearchTerm] = useState(initialSearchTerm || '');
  const [genderFilter, setGenderFilter] = useState<string>(initialGenderFilter || 'All');
  const [countryFilter, setCountryFilter] = useState<string>(initialCountryFilter || 'All');
  const [minAge, setMinAge] = useState(initialMinAge ? String(initialMinAge) : 'All');
  const [maxAge, setMaxAge] = useState(initialMaxAge ? String(initialMaxAge) : 'All');
  const [height, setHeight] = useState('All');
  const [jobType, setJobType] = useState('All');
  const [professionFilter, setProfessionFilter] = useState('All');
  const [qualification, setQualification] = useState('All');
  const [religion, setReligion] = useState('All');
  const [city, setCity] = useState('All');
  const [permanentCountry, setPermanentCountry] = useState('All');
  const [permanentCity, setPermanentCity] = useState('All');
  const [maritalStatusFilter, setMaritalStatusFilter] = useState('All');
  const [assignedScope, setAssignedScope] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    setSearchTerm(initialSearchTerm || '');
    setAppliedSearchTerm(initialSearchTerm || '');
  }, [initialSearchTerm]);

  useEffect(() => {
    if (isHomePage || !onDirectoryFiltersChange) return;
    if (minAge !== 'All' && maxAge !== 'All' && Number(minAge) > Number(maxAge)) return;
    const timeout = window.setTimeout(() => {
      onDirectoryFiltersChange({
        q: appliedSearchTerm.trim(),
        gender: genderFilter === 'All' ? '' : genderFilter,
        country: countryFilter === 'All' ? '' : countryFilter,
        profession: professionFilter === 'All' ? '' : professionFilter,
        minAge: minAge === 'All' ? '' : minAge,
        maxAge: maxAge === 'All' ? '' : maxAge,
        height: height === 'All' ? '' : height,
        jobType: jobType === 'All' ? '' : jobType,
        qualification: qualification === 'All' ? '' : qualification,
        religion: religion === 'All' ? '' : religion,
        city: city === 'All' ? '' : city,
        permanentCountry: permanentCountry === 'All' ? '' : permanentCountry,
        permanentCity: permanentCity === 'All' ? '' : permanentCity,
        maritalStatus: maritalStatusFilter === 'All' ? '' : maritalStatusFilter,
        assignedScope: isStaffView ? assignedScope : '',
      });
    }, 220);
    return () => window.clearTimeout(timeout);
  }, [
    assignedScope,
    city,
    countryFilter,
    genderFilter,
    height,
    isHomePage,
    isStaffView,
    jobType,
    maritalStatusFilter,
    maxAge,
    minAge,
    onDirectoryFiltersChange,
    permanentCity,
    permanentCountry,
    professionFilter,
    qualification,
    religion,
    appliedSearchTerm,
  ]);

  // Directory pages are filtered and counted by the API before pagination.
  const displayedProfiles = isHomePage ? profiles.slice(0, 3) : profiles;
  const totalPages = Math.max(1, Math.ceil(directoryTotal / directoryPageSize));
  const firstVisibleProfile = directoryTotal === 0 ? 0 : (directoryPage - 1) * directoryPageSize + 1;
  const lastVisibleProfile = Math.min(directoryPage * directoryPageSize, directoryTotal);
  const SectionHeading = isHomePage ? 'h2' : 'h1';

  const resetFilters = () => {
    setSearchTerm('');
    setAppliedSearchTerm('');
    onSearchTermChange?.('');
    onDirectoryPageChange?.(1);
    setGenderFilter('All');
    setCountryFilter('All');
    setMinAge('All');
    setMaxAge('All');
    setHeight('All');
    setJobType('All');
    setProfessionFilter('All');
    setQualification('All');
    setReligion('All');
    setCity('All');
    setPermanentCountry('All');
    setPermanentCity('All');
    setMaritalStatusFilter('All');
    setAssignedScope('all');
    onDirectoryFiltersChange?.({});
  };

  const scrollToDirectoryHeading = () => {
    window.requestAnimationFrame(() => {
      const heading = document.getElementById('candidate-directory-heading');
      heading?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  };

  const handleDirectoryPageChange = (page: number) => {
    onDirectoryPageChange?.(page);
    scrollToDirectoryHeading();
  };

  const handleProfileAction = (profile: MatrimonialProfile) => {
    if (isHomePage && onHomeProfileAction) {
      onHomeProfileAction();
      return;
    }
    onSelectProfile(profile);
  };

  const ageRangeInvalid = Boolean(
    minAge !== 'All' && maxAge !== 'All' && Number(minAge) > Number(maxAge),
  );
  const activeFilterCount = [
    appliedSearchTerm.trim(),
    genderFilter !== 'All' ? genderFilter : '',
    countryFilter !== 'All' ? countryFilter : '',
    minAge !== 'All' ? minAge : '',
    maxAge !== 'All' ? maxAge : '',
    height !== 'All' ? height : '',
    jobType !== 'All' ? jobType : '',
    professionFilter !== 'All' ? professionFilter : '',
    qualification !== 'All' ? qualification : '',
    religion !== 'All' ? religion : '',
    city !== 'All' ? city : '',
    permanentCountry !== 'All' ? permanentCountry : '',
    permanentCity !== 'All' ? permanentCity : '',
    maritalStatusFilter !== 'All' ? maritalStatusFilter : '',
    isStaffView && assignedScope !== 'all' ? assignedScope : '',
  ].filter(Boolean).length;
  const renderSelect = (
    label: string,
    value: string,
    onChange: (value: string) => void,
    values: Array<string | number>,
    allLabel: string,
    allValue = 'All',
    displayLabel?: (option: string) => string,
  ) => {
    const options: SearchableSelectOption[] = [
      { value: allValue, label: allLabel },
      ...values.map((raw) => {
        const option = String(raw);
        return { value: option, label: displayLabel?.(option) ?? option };
      }),
    ];
    return (
    <label className="block min-w-0">
      <span className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      <SearchableSelect
        value={value}
        onChange={onChange}
        options={options}
        placeholder={allLabel}
        searchPlaceholder={`Search ${label.toLowerCase()}…`}
        aria-label={label}
        className="w-full"
        inputClassName="!rounded-lg !py-2 !text-xs"
      />
    </label>
    );
  };

  return (
    <section
      id="profiles-section"
      className={`relative ${isHomePage ? 'overflow-hidden' : 'overflow-visible'} ${
        isHomePage
          ? 'bg-[#F5F7FC] text-[#11165A] pt-10 pb-10 sm:pt-12 sm:pb-12 border-t border-b border-[#E3E7F2]'
          : 'profile-directory bg-white text-[#11165A] pb-8 sm:pb-12'
      } transition-colors duration-200`}
    >
      {!isHomePage && (
        <div className="profile-directory-hero">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
            <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D91B2B] sm:text-xs">
              <span className="h-px w-5 bg-[#D91B2B]" />
              Shadikabbo · Verified biodatas
            </p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <SectionHeading
                  id="candidate-directory-heading"
                  className="scroll-mt-28 font-display text-3xl font-semibold leading-tight tracking-tight text-[#11165A] sm:text-4xl"
                >
                  Matrimonial Profiles
                </SectionHeading>
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#555E7A] sm:text-sm">
                  Browse thoroughly vetted candidate biodatas across Bangladesh and the global diaspora.
                </p>
              </div>
              <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[#DCE1F0] bg-[#F5F7FC] px-3 py-2 text-[10px] font-medium text-[#1F2687] sm:text-xs">
                <ShieldCheck className="h-4 w-4 text-[#D91B2B]" />
                Respectful, privacy-first introductions
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Header */}
        {isHomePage && <div className="mb-4 flex items-center justify-between gap-2 sm:mb-6">
          <div>
            <SectionHeading
              className="text-lg font-extrabold font-display tracking-tight leading-tight text-[#11165A] sm:text-2xl lg:text-3xl"
            >
              {siteSettings?.featuredSectionTitle || 'Featured Profiles'}
            </SectionHeading>
            <p className={`text-xs sm:text-sm mt-0.5 max-w-xl ${isHomePage ? 'text-[#555E7A] hidden sm:block' : 'text-slate-500'}`}>
              {siteSettings?.featuredSectionSubtitle || 'Handpicked and verified biodatas ready for meaningful matrimonial connections.'}
            </p>
          </div>

          {onViewMore ? (
            <button
              onClick={onViewMore}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-5 sm:py-2 rounded-xl bg-gradient-to-r from-[#D91B2B] to-[#b51422] hover:brightness-110 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-900/20 transition-all group shrink-0 cursor-pointer"
              data-testid="button-view-more-profiles"
            >
              <span>See More</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          ) : null}
        </div>}

        {!isHomePage && (
          <div className="profile-directory-toolbar">
            <form
              className="profile-directory-search-form"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                const nextSearch = searchTerm.trim();
                setAppliedSearchTerm(nextSearch);
                onSearchTermChange?.(nextSearch);
                onDirectoryPageChange?.(1);
              }}
            >
              <div className="relative min-w-0 flex-1">
                <Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder={isStaffView ? 'Search name, SK-ID, phone, profession, or location…' : 'Search by name, SK-ID, profession, location, or education…'}
                  aria-label="Search profiles"
                  data-testid="input-profile-search"
                  className="w-full rounded-xl border border-[#DCE1F0] bg-white py-3 pl-10 pr-4 text-sm text-[#11165A] shadow-inner shadow-slate-900/[0.02] outline-none transition focus:border-[#1F2687] focus:ring-2 focus:ring-[#1F2687]/10"
                />
              </div>
              <button
                type="submit"
                disabled={searchTerm.trim() === appliedSearchTerm.trim()}
                data-testid="button-submit-profile-search"
                className="profile-directory-search-button"
              >
                <Search aria-hidden="true" className="h-4 w-4" />
                <span>Search</span>
              </button>
            </form>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
                data-testid="button-toggle-profile-filters"
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors sm:px-4 ${
                  filtersOpen
                    ? 'bg-[#1F2687] text-white'
                    : 'border border-[#DCE1F0] bg-white text-[#11165A] hover:border-[#1F2687]/40 hover:text-[#1F2687]'
                }`}
              >
                <Filter className="h-3.5 w-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && <span className="rounded-full bg-white/15 px-1.5">{activeFilterCount}</span>}
              </button>
              <div className="flex items-center rounded-xl border border-[#DCE1F0] bg-white p-1 shadow-sm" aria-label="Profile view">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`rounded-lg p-1.5 transition-colors ${viewMode === 'grid' ? 'bg-[#1F2687] text-white' : 'text-slate-500 hover:text-[#1F2687]'}`}
                  title="Grid view"
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  data-testid="button-profile-grid-view"
                >
                  <Grid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`rounded-lg p-1.5 transition-colors ${viewMode === 'list' ? 'bg-[#1F2687] text-white' : 'text-slate-500 hover:text-[#1F2687]'}`}
                  title="List view"
                  aria-label="List view"
                  aria-pressed={viewMode === 'list'}
                  data-testid="button-profile-list-view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  data-testid="button-clear-profile-filters"
                  className="hidden rounded-xl px-2 py-2 text-xs font-semibold text-[#1F2687] hover:bg-[#F5F7FC] sm:inline-flex"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        )}

        {!isHomePage && filtersOpen && (
          <section className="profile-directory-filters" aria-label="Profile filters">
            <div className="profile-directory-filters-heading">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-[#11165A]">
                <Filter className="h-4 w-4 text-[#1F2687]" />
                Filters
              </h2>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  data-testid="button-reset-profile-filters"
                  className="text-[11px] font-semibold text-[#D91B2B] hover:underline"
                >
                  Reset all
                </button>
              )}
            </div>
            <div className="profile-directory-filter-grid">
              {renderSelect('Minimum age', minAge, setMinAge, AGE_FILTER_OPTIONS, 'All ages')}
              {renderSelect('Maximum age', maxAge, setMaxAge, AGE_FILTER_OPTIONS, 'All ages')}
              {renderSelect('Gender', genderFilter, setGenderFilter, filterOptions?.genders || [], 'All genders')}
              {renderSelect('Height', height, setHeight, filterOptions?.heights || [], 'All heights')}
              {renderSelect('Job type', jobType, setJobType, filterOptions?.jobTypes || [], 'All job types')}
              {renderSelect('Profession', professionFilter, setProfessionFilter, filterOptions?.professions || [], 'All professions')}
              {renderSelect('Qualification', qualification, setQualification, filterOptions?.qualifications || [], 'All qualifications')}
              {renderSelect('Religion', religion, setReligion, filterOptions?.religions || [], 'All religions')}
              {renderSelect('Present country', countryFilter, setCountryFilter, filterOptions?.presentCountries || [], 'All countries')}
              {renderSelect('Present city', city, setCity, filterOptions?.presentCities || [], 'All cities')}
              {renderSelect('Permanent country', permanentCountry, setPermanentCountry, filterOptions?.permanentCountries || [], 'All countries')}
              {renderSelect('Permanent city', permanentCity, setPermanentCity, filterOptions?.permanentCities || [], 'All cities')}
              {renderSelect('Marital status', maritalStatusFilter, setMaritalStatusFilter, filterOptions?.maritalStatuses || [], 'All statuses')}
              {isStaffView && renderSelect('Assignment', assignedScope, setAssignedScope, ['assigned', 'unassigned', 'mine'], 'All profiles')}
            </div>
            {ageRangeInvalid && <p className="mt-3 text-xs font-medium text-rose-600" role="alert">Minimum age must not exceed maximum age.</p>}
          </section>
        )}

        <div className={!isHomePage ? 'profile-directory-results' : ''}>

        {/* Profiles Content */}
        {!isHomePage && directoryTotal > 0 && (
          <div className="profile-directory-countbar">
            <span>
              Showing <strong>{firstVisibleProfile}–{lastVisibleProfile}</strong> of <strong>{directoryTotal}</strong> profiles
            </span>
            <span className="hidden sm:inline">Family-first introductions</span>
          </div>
        )}
        {!isHomePage && isLoading && displayedProfiles.length > 0 && (
          <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500" role="status">
            <LoaderCircle className="h-3.5 w-3.5 animate-spin text-[#D91B2B]" />
            Updating profiles…
          </div>
        )}
        {displayedProfiles.length === 0 && isLoading ? (
          <div className={isHomePage ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4' : 'profile-directory-card-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4'} role="status" aria-label="Loading candidate profiles">
            {Array.from({ length: Math.min(directoryPageSize, 8) }, (_, index) => (
              <div key={index} className="h-[286px] rounded-2xl border border-slate-200 bg-white p-4 shadow-sm animate-pulse">
                <div className="h-4 w-24 rounded bg-slate-100" />
                <div className="mx-auto mt-5 h-20 w-20 rounded-full bg-slate-100" />
                <div className="mx-auto mt-4 h-4 w-3/5 rounded bg-slate-100" />
                <div className="mx-auto mt-2 h-3 w-2/5 rounded bg-slate-100" />
                <div className="mt-5 space-y-3">
                  <div className="h-3 rounded bg-slate-100" />
                  <div className="h-3 w-4/5 rounded bg-slate-100" />
                  <div className="h-3 w-3/5 rounded bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedProfiles.length === 0 ? (
          /* Empty State */
          <div className={`${isHomePage
            ? 'mx-auto max-w-lg space-y-3 py-8 text-center text-[#555E7A]'
            : 'mx-auto max-w-lg space-y-4 rounded-3xl border border-[#E3E7F2] bg-white p-12 text-center shadow-sm'
          }`}>
            <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center bg-rose-50 text-[#D91B2B]">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold font-display text-[#11165A]">
              {isHomePage ? 'No Featured Profiles Yet' : 'No Matching Profiles Found'}
            </h3>
            <p className="text-xs text-[#555E7A] leading-relaxed">
              {isHomePage
                ? 'Homepage profiles appear here after a superadmin selects real, completed member profiles.'
                : "We couldn't find candidates matching your current criteria. Try expanding your age range, clearing specific filters, or searching for other districts."}
            </p>
            {!isHomePage && (
              <button
                onClick={resetFilters}
                className="px-5 py-2.5 bg-[#1F2687] text-white text-xs font-bold rounded-xl hover:bg-[#11165A] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : isHomePage || viewMode === 'grid' ? (
          /* GRID VIEW - On mobile view for Home Page: grid-cols-3 keeps all 3 profiles strictly in 1 line */
          <div
            className={
              isHomePage
                ? 'grid grid-cols-3 gap-2 sm:gap-4 lg:gap-6'
                : 'profile-directory-card-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4'
            }
            aria-busy={isLoading}
          >
            {displayedProfiles.map((p) => {
              const isShortlisted = shortlistedIds.includes(p.id);

              return (
                <div
                  key={p.id}
                  className={`group bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-[0_5px_18px_rgba(22,32,91,0.07)] hover:shadow-[0_12px_26px_rgba(22,32,91,0.13)] hover:border-[#D91B2B]/30 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between ${!isHomePage ? 'profile-directory-card candidate-card-enter' : ''}`}
                  data-testid={`card-profile-${p.id}`}
                >
                  <div>
                    {/* Top Badges Bar */}
                    <div className="flex items-center justify-between gap-1 mb-1 sm:mb-2">
                      <span className="font-mono text-[7px] sm:text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 sm:px-2 py-0.5 rounded border border-slate-200">
                        {p.profileId}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className={`text-[7px] sm:text-[9px] font-bold px-1 sm:px-1.5 py-0.5 rounded ${
                          p.gender === 'Female' ? 'bg-rose-50 text-[#D91B2B] border border-rose-100' : 'bg-blue-50 text-[#1f2687] border border-blue-100'
                        }`}>
                          {p.gender === 'Female' ? 'Bride' : 'Groom'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                             if (isHomePage && onHomeProfileAction) {
                               onHomeProfileAction();
                             } else {
                               onToggleShortlist(p.id);
                             }
                          }}
                          className={`p-1 sm:p-1.5 rounded-full transition-all ${
                            isShortlisted
                              ? 'bg-rose-500 text-white shadow-xs'
                              : 'bg-slate-100 hover:bg-rose-50 text-slate-400 hover:text-rose-600'
                          }`}
                          title={isShortlisted ? 'Remove from shortlist' : 'Shortlist profile'}
                        >
                          <Heart className={`w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 ${isShortlisted ? 'fill-white' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Circular Smart Profile Avatar */}
                    <div
                      onClick={() => handleProfileAction(p)}
                      role={isHomePage ? undefined : 'button'}
                      tabIndex={isHomePage ? undefined : 0}
                      onKeyDown={(event) => {
                        if (!isHomePage && (event.key === 'Enter' || event.key === ' ')) {
                          event.preventDefault();
                          handleProfileAction(p);
                        }
                      }}
                      data-testid={`button-open-profile-${p.id}`}
                      className={`relative cursor-pointer group/avatar ${isHomePage ? 'mx-auto my-1 w-fit sm:my-2' : 'profile-directory-photo mb-3'}`}
                    >
                      <div className={isHomePage ? 'mx-auto h-16 w-16 overflow-hidden rounded-full bg-slate-100 shadow-sm ring-2 ring-[#D91B2B]/15 transition-all duration-200 group-hover/avatar:ring-[#D91B2B]/60 sm:h-[76px] sm:w-[76px] sm:ring-[3px]' : 'h-full w-full overflow-hidden rounded-lg bg-slate-100'}>
                        <img
                          src={p.avatar}
                          alt={p.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover/avatar:scale-110 transition-transform duration-500"
                        />
                      </div>
                      {p.isVerified && (
                        <div
                          className="absolute bottom-0 right-0 sm:right-1 bg-emerald-500 text-white p-0.5 sm:p-1 rounded-full ring-2 ring-white shadow-xs"
                          title="Verified Profile"
                        >
                          <ShieldCheck className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
                        </div>
                      )}
                    </div>

                    {/* Candidate Name & Vital Specs */}
                    <div className={isHomePage ? 'my-1 text-center sm:my-2' : 'profile-directory-card-heading'}>
                      <h3
                        onClick={() => handleProfileAction(p)}
                        className={`${isHomePage ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'} font-bold text-[#11165A] leading-tight truncate cursor-pointer hover:text-[#D91B2B] transition-colors`}
                      >
                        {p.name}
                      </h3>
                      {(p.age || p.height) && (
                        <p className={`${isHomePage ? 'text-[8px] sm:text-xs' : 'text-[10px] sm:text-xs'} text-slate-500 truncate mt-0.5`}>
                          {[p.age ? `${p.age} yrs` : '', p.height].filter(Boolean).join(' • ')}
                        </p>
                      )}
                    </div>

                    {/* Candidate Details */}
                    <div className={`space-y-1.5 text-[10px] sm:text-[11px] text-slate-600 my-2 pt-2 border-t border-slate-100 ${!isHomePage ? 'profile-directory-card-details' : ''}`}>
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <Briefcase className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 text-[#D91B2B]" />
                        <span className="truncate font-medium text-slate-800">
                          {p.profession}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <GraduationCap className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 shrink-0 text-[#1F2687]" />
                        <span className="truncate text-slate-600">
                          {p.highestDegree}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        <MapPin className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate text-slate-600">
                          {p.presentCity}, {p.presentCountry}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="pt-2 sm:pt-2.5 border-t border-slate-100 flex gap-1 sm:gap-2 mt-1 sm:mt-2">
                    <button
                      onClick={() => handleProfileAction(p)}
                      data-testid={`button-view-biodata-${p.id}`}
                      className={`flex-1 py-1 sm:py-2 text-center text-[8px] sm:text-xs font-semibold rounded-md sm:rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-0.5 sm:gap-1 ${!isHomePage ? 'profile-directory-view-button' : ''}`}
                    >
                      <Eye className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
                      <span className="hidden sm:inline">View </span>Bio
                    </button>
                    {isHomePage && (
                      <button
                        onClick={() => {
                          if (onHomeProfileAction) {
                            onHomeProfileAction();
                          } else {
                            onSelectProfile(p);
                          }
                        }}
                        className="flex-1 py-1 sm:py-2 text-center text-[8px] sm:text-xs font-bold rounded-md sm:rounded-xl transition-colors flex items-center justify-center gap-0.5 sm:gap-1 bg-[#D91B2B] hover:bg-[#b91422] text-white shadow-2xs"
                      >
                        <UserCheck className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
                        <span className="hidden sm:inline">Register to View</span>
                        <span className="sm:hidden">Register</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* LIST VIEW */
          <div className="space-y-4">
            {displayedProfiles.map((p) => {
              const isShortlisted = shortlistedIds.includes(p.id);

              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 hover:shadow-md transition-shadow flex flex-col sm:flex-row items-center gap-5"
                >
                  <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden shrink-0 bg-slate-100 ring-4 ring-rose-500/20 shadow-md">
                    <img
                      src={p.avatar}
                      alt={p.name}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-0 inset-x-0 font-mono text-[8px] font-bold bg-black/70 text-white text-center py-0.5">
                      {p.profileId}
                    </span>
                  </div>

                  <div className="flex-1 text-center sm:text-left space-y-1.5">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                      <h3 className="text-base font-bold text-slate-900 font-display">
                        {p.name}
                      </h3>
                      {p.isVerified && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {p.gender === 'Female' ? 'Bride' : 'Groom'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 font-medium">
                      {p.age} Years • {p.height} • {p.maritalStatus} • {p.religion}
                    </p>

                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs text-slate-600 pt-1">
                      <span className="flex items-center gap-1 font-medium text-slate-800">
                        <Briefcase className="w-3.5 h-3.5 text-[#D91B2B]" />
                        {p.profession} ({p.jobTitle})
                      </span>
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-[#1f2687]" />
                        {p.education}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {p.presentCity}, {p.presentCountry}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-1 pt-1">{p.bio}</p>
                  </div>

                  <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                    <button
                      onClick={() => onSelectProfile(p)}
                      className="flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      View Biodata
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isHomePage && directoryTotal > 0 && (
          <nav
            aria-label="Candidate profile pages"
            className="mt-6 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-[0_4px_16px_rgba(22,32,91,0.06)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <p className="text-xs font-medium text-slate-500">
              Showing <span className="font-bold text-[#1f2687]">{firstVisibleProfile}–{lastVisibleProfile}</span> of{' '}
              <span className="font-bold text-[#1f2687]">{directoryTotal}</span> profiles
            </p>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <label className="flex shrink-0 items-center gap-1.5 text-[11px] text-slate-500 sm:gap-2 sm:text-xs">
                Per page
                <SearchableSelect
                  value={String(directoryPageSize)}
                  onChange={(value) => onDirectoryPageSizeChange?.(Number(value))}
                  options={[12, 24, 36, 48].map((size) => ({ value: String(size), label: String(size) }))}
                  placeholder="12"
                  searchPlaceholder="Search page size…"
                  aria-label="Profiles per page"
                  className="w-20"
                  inputClassName="!h-8 !rounded-lg !py-1 !text-xs !font-semibold sm:!h-9"
                />
              </label>
              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => handleDirectoryPageChange(directoryPage - 1)}
                  disabled={directoryPage <= 1 || isLoading}
                  aria-label="Previous page"
                  className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-slate-200 px-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:gap-1 sm:px-2.5"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous</span>
                </button>
                {Array.from(
                  { length: Math.min(5, totalPages) },
                  (_, index) => Math.max(1, Math.min(totalPages - 4, directoryPage - 2)) + index,
                ).map((page) => {
                  const visibleOnMobile = Math.abs(page - directoryPage) <= 1;
                  return (
                    <button
                      key={page}
                      type="button"
                      onClick={() => handleDirectoryPageChange(page)}
                      disabled={isLoading}
                      aria-current={page === directoryPage ? 'page' : undefined}
                      aria-label={`Page ${page}`}
                      className={`${visibleOnMobile ? 'inline-flex' : 'hidden sm:inline-flex'} h-8 min-w-8 items-center justify-center rounded-lg px-1.5 text-xs font-bold transition-colors disabled:cursor-wait sm:h-9 sm:min-w-9 sm:px-2 ${
                        page === directoryPage
                          ? 'bg-[#1f2687] text-white shadow-sm'
                          : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {page}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleDirectoryPageChange(directoryPage + 1)}
                  disabled={directoryPage >= totalPages || isLoading}
                  aria-label="Next page"
                  className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-slate-200 px-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:gap-1 sm:px-2.5"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </nav>
        )}
      </div>
      </div>
    </section>
  );
};
