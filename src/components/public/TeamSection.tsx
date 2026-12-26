import React, { useMemo, useState } from 'react';
import { Phone } from 'lucide-react';

import { useHomeLang } from '../home-v2/HomeLang';
import { TEAM_MEMBERS, type TeamGroup, type TeamMember } from './teamMembers';

type BranchFilter = 'all' | 'Uttara' | 'Dhanmondi';

const DESIGNATION_BN: Record<string, string> = {
  'Owner & Chief Executive Officer': 'মালিক ও প্রধান নির্বাহী কর্মকর্তা',
  'Managing Director': 'ব্যবস্থাপনা পরিচালক',
  'General Manager': 'জেনারেল ম্যানেজার',
  Admin: 'অ্যাডমিন',
  Matchmaker: 'ম্যাচমেকার',
  'Client Relations Officer': 'ক্লায়েন্ট রিলেশনস অফিসার',
};

const GROUP_ORDER: { key: TeamGroup; label: { en: string; bn: string } }[] = [
  { key: 'management', label: { en: 'Management', bn: 'ব্যবস্থাপনা' } },
  { key: 'matchmaker', label: { en: 'Matchmakers', bn: 'ম্যাচমেকার' } },
  { key: 'client-relations', label: { en: 'Client Relations', bn: 'ক্লায়েন্ট রিলেশনস' } },
];

const BRANCH_LABEL: Record<TeamMember['branch'], { en: string; bn: string }> = {
  Uttara: { en: 'Uttara', bn: 'উত্তরা' },
  Dhanmondi: { en: 'Dhanmondi', bn: 'ধানমন্ডি' },
};

const FILTERS: { key: BranchFilter; label: { en: string; bn: string } }[] = [
  { key: 'all', label: { en: 'All', bn: 'সব' } },
  { key: 'Uttara', label: { en: 'Uttara', bn: 'উত্তরা' } },
  { key: 'Dhanmondi', label: { en: 'Dhanmondi', bn: 'ধানমন্ডি' } },
];

const TeamAvatar: React.FC<{ member: TeamMember }> = ({ member }) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(member.photo) && !failed;
  const initial = member.name.trim().charAt(0).toUpperCase();

  return (
    <div className="mx-auto flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#11165a] ring-2 ring-[#e3e6f2] sm:h-20 sm:w-20">
      {showImage ? (
        <img
          src={`${import.meta.env.BASE_URL}team/${member.photo}`}
          alt={member.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="font-display text-2xl font-semibold text-[#f5e9dc] sm:text-[1.75rem]"
        >
          {initial}
        </span>
      )}
    </div>
  );
};

const TeamCard: React.FC<{ member: TeamMember; lang: 'bn' | 'en' }> = ({ member, lang }) => {
  const designation =
    lang === 'bn' ? (DESIGNATION_BN[member.designation] ?? member.designation) : member.designation;
  const branchText = BRANCH_LABEL[member.branch][lang];

  return (
    <article
      className="flex h-full min-w-0 flex-col rounded-2xl border border-[#e3e6f2] bg-white p-3 text-center transition-colors hover:border-[#cfd6ea] sm:p-5"
      data-testid={`card-team-${member.phone}`}
    >
      <TeamAvatar member={member} />

      <h4 className="mt-3 break-words font-display text-base font-semibold leading-snug text-[#11165a] sm:mt-4 sm:text-lg">
        {member.name}
      </h4>

      <p className="mt-1 break-words text-[11px] font-semibold leading-snug text-[#545b6d] sm:text-xs">
        {designation}
      </p>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
        <span className="inline-flex items-center rounded-full bg-[#f4f6fb] px-2 py-0.5 text-[10px] font-semibold text-[#1f2687] ring-1 ring-[#e3e6f2] sm:px-2.5 sm:text-[11px]">
          {branchText}
        </span>
      </div>

      {member.staffId && (
        <p className="mt-2 break-all font-mono text-[10px] font-medium text-[#646a78] sm:text-[11px]">
          ID: {member.staffId}
        </p>
      )}

      <div className="mt-auto pt-3 sm:pt-4">
        <a
          href={`tel:+88${member.phone}`}
          aria-label={
            lang === 'bn' ? `${member.name}-কে কল করুন ${member.phone}` : `Call ${member.name} at ${member.phone}`
          }
          className="inline-flex w-full min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#e3e6f2] bg-[#f4f6fb] px-2 py-2 text-[11px] font-bold tabular-nums text-[#11165a] transition-colors hover:border-[#11165a] hover:bg-[#11165a] hover:text-white active:scale-[0.98] sm:min-h-[40px] sm:gap-2 sm:px-3 sm:text-xs"
        >
          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{member.phone}</span>
        </a>
      </div>
    </article>
  );
};

export const TeamSection: React.FC = () => {
  const { lang } = useHomeLang();
  const [branchFilter, setBranchFilter] = useState<BranchFilter>('all');

  const t = (bn: string, en: string) => (lang === 'bn' ? bn : en);

  const groupedMembers = useMemo(() => {
    const filtered =
      branchFilter === 'all'
        ? TEAM_MEMBERS
        : TEAM_MEMBERS.filter((member) => member.branch === branchFilter);

    return GROUP_ORDER.map((group) => ({
      ...group,
      members: filtered.filter((member) => member.group === group.key),
    })).filter((group) => group.members.length > 0);
  }, [branchFilter]);

  return (
    <section
      id="team"
      aria-labelledby="about-team-title"
      data-testid="section-about-team"
      className="scroll-mt-[68px] border-b border-[#e3e6f2] bg-[#f4f6fb] sm:scroll-mt-[72px]"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b51e2b]">
              {t('অফিশিয়াল যোগাযোগ', 'Official contacts')}
            </p>
            <h2
              id="about-team-title"
              className={`mt-3 font-display text-2xl leading-snug text-[#11165a] sm:text-4xl ${
                lang === 'en' ? 'tracking-tight' : ''
              }`}
            >
              {t('আমাদের টিম', 'Our Team')}
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-[#52596a] sm:text-base">
              {t(
                'নিরাপত্তার জন্য শুধু এই অফিশিয়াল নম্বরগুলোতেই যোগাযোগ করুন।',
                'For your safety, contact us only through these official numbers.',
              )}
            </p>
          </div>

          <div
            role="group"
            aria-label={t('শাখা অনুযায়ী দেখুন', 'Filter team by branch')}
            data-testid="team-branch-filters"
            className="inline-flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-full border border-[#e3e6f2] bg-white p-1"
          >
            {FILTERS.map((filter) => {
              const isActive = branchFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setBranchFilter(filter.key)}
                  data-testid={`button-team-filter-${filter.key.toLowerCase()}`}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:px-4 sm:text-[13px] ${
                    isActive
                      ? 'bg-[#11165a] text-white'
                      : 'text-[#333b5c] hover:bg-[#eef1fa] hover:text-[#1f2687]'
                  }`}
                >
                  {filter.label[lang]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 space-y-10 sm:mt-12 sm:space-y-12">
          {groupedMembers.map((group) => (
            <div key={group.key} data-testid={`team-group-${group.key}`}>
              <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#e3e6f2] pb-2.5 sm:mb-5">
                <h3 className="font-display text-lg font-semibold text-[#11165a] sm:text-xl">
                  {group.label[lang]}
                </h3>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#545b6d] ring-1 ring-[#e3e6f2]">
                  {group.members.length}
                </span>
              </div>

              <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                {group.members.map((member) => (
                  <TeamCard key={`${member.group}-${member.phone}`} member={member} lang={lang} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TeamSection;
