// The live site serves photos from its own storage. Here the same addresses are
// answered with bundled pictures, or with whatever was uploaded in this preview.
const files = import.meta.glob('./assets/**/*.{svg,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const bundled = new Map(Object.entries(files).map(([file, url]) => [file.replace(/^.*\//, '').replace(/\.\w+$/, ''), url]));
const uploads = new Map<string, string>();
let photoOfProfile: (profileId: string, imageKey: string) => unknown = () => undefined;

export const samplePhoto = (gender: string, index: number) => bundled.get(`${gender === 'Female' ? 'f' : 'm'}${(index % 6) + 1}`) || '';
export const storeUpload = (id: string, file: Blob) => { uploads.set(id, URL.createObjectURL(file)); };
export const setProfilePhotoLookup = (lookup: typeof photoOfProfile) => { photoOfProfile = lookup; };

export function resolveImage(source: string): string {
  const path = source.replace(/^https?:\/\/[^/]+(?=\/api\/storage\/)/, '');
  if (!path.startsWith('/api/storage/')) return source;
  const profile = /^\/api\/storage\/profile-photos\/([^/]+)\/([^/?]+)/.exec(path);
  if (profile) return resolveImage(String(photoOfProfile(profile[1], profile[2]) || ''));
  const id = /([\w-]+)(?:\?.*)?$/.exec(path)?.[1] || '';
  return uploads.get(id) || bundled.get(id) || bundled.get('f1') || source;
}

export function installImages() {
  const proto = HTMLImageElement.prototype;
  const setAttribute = proto.setAttribute;
  proto.setAttribute = function (name: string, value: string) {
    setAttribute.call(this, name, name === 'src' ? resolveImage(String(value)) : value);
  };
  const src = Object.getOwnPropertyDescriptor(proto, 'src');
  if (src?.set) Object.defineProperty(proto, 'src', { ...src, set(value: string) { src.set!.call(this, resolveImage(String(value))); } });
}
