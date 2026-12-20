import {File, Paths} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import {showErrorToast, showInfoToast} from '~/lib/Toast';
import {fetchResourceDownloadUrl} from '~/services/training.service';

/** Viewer me khulte hain; baaki (PPT / Word) sirf download */
export const VIEWABLE_RESOURCE_TYPES = ['PDF', 'IMAGE'];

/** Sections pehle, phir bina phase wale — player ka prev / next isi kram me */
export const flattenSessions = (data: any): any[] => [
  ...(data?.sections || []).flatMap((s: any) => s.lessons || []),
  ...(data?.lessons || []),
];

/**
 * Session id → "Session 16" / "Intro 2" — web jaisa: ginti phases ke paar
 * chalti hai, intro phase ki apni.
 */
export const sessionNumbers = (sections: any[] = [], loose: any[] = []) => {
  const numbers = new Map<string, string>();
  let count = 0;
  const add = (lessons: any[], intro: boolean) => {
    let introCount = 0;
    (lessons || []).forEach((l: any) => {
      const n = intro ? ++introCount : ++count;
      numbers.set(String(l._id), `${intro ? 'Intro' : 'Session'} ${n}`);
    });
  };
  (sections || []).forEach((s: any) => add(s.lessons, !!s.isIntro));
  add(loose, false);
  return numbers;
};

/** "1 hr 5 min" / "12 min" */
export const durationText = (sec?: number) => {
  const mins = Math.round(Number(sec || 0) / 60);
  if (!mins) return '';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} hr` : '', m ? `${m} min` : ''].filter(Boolean).join(' ');
};

/** Editor ka HTML → sada text (description ke liye) */
export const htmlToText = (html?: string) =>
  String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const DEFAULT_GROUP: Record<string, string> = {PDF: 'PDFs', IMAGE: 'Images', DOC: 'Documents'};

/** Admin ka group, warna type se — list jis kram me aayi, group usi kram me */
export const groupResources = (resources: any[] = []) => {
  const groups: {title: string; items: any[]}[] = [];
  resources.forEach(r => {
    const title = r.group || DEFAULT_GROUP[r.type] || 'Files';
    const g = groups.find(x => x.title === title);
    if (g) g.items.push(r);
    else groups.push({title, items: [r]});
  });
  return groups;
};

const safeName = (title: string) =>
  String(title || 'file')
    .replace(/[^A-Za-z0-9 _-]+/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'file';

/** Share sheet ko sahi type batao — WhatsApp PDF ko document (pehle page ke preview ke saath) bhejta hai */
const FILE_TYPES: Record<string, {mimeType: string; UTI: string}> = {
  pdf: {mimeType: 'application/pdf', UTI: 'com.adobe.pdf'},
  jpg: {mimeType: 'image/jpeg', UTI: 'public.jpeg'},
  jpeg: {mimeType: 'image/jpeg', UTI: 'public.jpeg'},
  png: {mimeType: 'image/png', UTI: 'public.png'},
  webp: {mimeType: 'image/webp', UTI: 'org.webmproject.webp'},
  ppt: {mimeType: 'application/vnd.ms-powerpoint', UTI: 'com.microsoft.powerpoint.ppt'},
  pptx: {
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    UTI: 'org.openxmlformats.presentationml.presentation',
  },
  doc: {mimeType: 'application/msword', UTI: 'com.microsoft.word.doc'},
  docx: {
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    UTI: 'org.openxmlformats.wordprocessingml.document',
  },
};

/** Admin ne download band kiya ho to share bhi nahi (backend bhi rokta hai) */
export const canShareResource = (resource: any) => resource?.isDownloadable !== false;

let busy = false;

/**
 * File cache me laakar share sheet kholta hai — "Download" (Files me save /
 * kisi app me kholna) aur "Share" (WhatsApp etc.) dono yahi. File asli naam
 * (resource ka title) aur sahi type ke saath jaati hai.
 */
const openInShareSheet = async (resource: any, mode: 'share' | 'download') => {
  if (!canShareResource(resource)) {
    showInfoToast(mode === 'share' ? "This file can't be shared" : 'This file can only be viewed');
    return;
  }
  if (busy) return;
  busy = true;
  try {
    showInfoToast(mode === 'share' ? 'Preparing to share…' : 'Downloading…');
    const url = await fetchResourceDownloadUrl(resource._id);
    if (!url) throw new Error('File missing');
    const ext = (url.split('?')[0].split('.').pop() || '').toLowerCase();
    const name = `${safeName(resource.title)}${ext && ext.length <= 5 ? `.${ext}` : ''}`;
    const file = await File.downloadFileAsync(url, new File(Paths.cache, name), {idempotent: true});
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        ...FILE_TYPES[ext],
        dialogTitle: mode === 'share' ? `Share ${resource.title || 'file'}` : resource.title,
      });
    } else {
      showInfoToast('Downloaded', name);
    }
  } catch (e: any) {
    showErrorToast(
      e?.message || (mode === 'share' ? "Couldn't share this file" : "Couldn't download this file"),
    );
  } finally {
    busy = false;
  }
};

export const downloadTrainingResource = (resource: any) => openInShareSheet(resource, 'download');

export const shareTrainingResource = (resource: any) => openInShareSheet(resource, 'share');
