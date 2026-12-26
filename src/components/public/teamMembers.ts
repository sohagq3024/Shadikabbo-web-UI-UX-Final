export type TeamGroup = 'management' | 'matchmaker' | 'client-relations';

export interface TeamMember {
  name: string;
  designation: string;
  group: TeamGroup;
  branch: 'Uttara' | 'Dhanmondi';
  phone: string;
  staffId?: string;
  photo?: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  { name: 'Esha Jahan', designation: 'Owner & Chief Executive Officer', group: 'management', branch: 'Uttara', phone: '01901408750' },
  { name: 'Atik Hasan', designation: 'Managing Director', group: 'management', branch: 'Uttara', phone: '01957085704' },
  { name: 'Sohag', designation: 'General Manager', group: 'management', branch: 'Uttara', phone: '01901923027', staffId: 'SK-2026-DMIN', photo: 'sohag.webp' },
  { name: 'Arman', designation: 'Admin', group: 'management', branch: 'Uttara', phone: '01901923020', photo: 'arman.webp' },
  { name: 'Tumpa', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01901408753', staffId: 'SK-2026-4970', photo: 'tumpa.webp' },
  { name: 'Liza', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01948620366', staffId: 'SK-2026-4916', photo: 'liza.webp' },
  { name: 'Marufa', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01901408755', photo: 'marufa.webp' },
  { name: 'Tanjim', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01901408758', photo: 'tanjim.webp' },
  { name: 'Orin', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01901408754', staffId: 'SK-2026-7653', photo: 'orin.webp' },
  { name: 'Jannat', designation: 'Matchmaker', group: 'matchmaker', branch: 'Uttara', phone: '01901923021', staffId: 'SK-2026-8346', photo: 'jannat.webp' },
  { name: 'Sumaiya', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Dhanmondi', phone: '01985107078', staffId: 'SK-2026-6962', photo: 'sumaiya.webp' },
  { name: 'Anonna', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Dhanmondi', phone: '01957085702', staffId: 'SK-2026-2628', photo: 'anonna.webp' },
  { name: 'Anamika', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01949344216', staffId: 'SK-2026-8780', photo: 'anamika.webp' },
  { name: 'Mim', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01928217507', staffId: 'SK-2026-1489', photo: 'mim.webp' },
  { name: 'Soha', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01901408752', staffId: 'SK-2026-8596', photo: 'soha.webp' },
  { name: 'Shamim', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01901408756', staffId: 'SK-2026-7251', photo: 'shamim.webp' },
  { name: 'Israt', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01901408751', staffId: 'SK-2026-4329', photo: 'israt.webp' },
  { name: 'Mahmud', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01901923029', staffId: 'SK-2026-8577', photo: 'mahmud.webp' },
  { name: 'Meghla', designation: 'Client Relations Officer', group: 'client-relations', branch: 'Uttara', phone: '01901923028', staffId: 'SK-2026-5666', photo: 'meghla.webp' },
];
