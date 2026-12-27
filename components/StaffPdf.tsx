import React, {ComponentProps, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, View} from 'react-native';
import Pdf from 'react-native-pdf';
import {File, Paths} from 'expo-file-system';
import {useStaffMark, Watermark} from '~/components/Watermark';
import {stampPdf} from '~/lib/pdfWatermark';

type Props = Omit<ComponentProps<typeof Pdf>, 'source'> & {
  source: {uri: string; headers?: Record<string, string>};
  spinnerColor?: string;
  /** false = show the PDF as it is, without the staff's name + mobile */
  watermark?: boolean;
};

const remove = (file: File) => {
  try {
    if (file.exists) file.delete();
  } catch (e) {
    // Cache folder — the OS clears it anyway
  }
};

/** Escape spaces etc. (Android rejects them) without touching what's already escaped */
const safeUrl = (uri: string) => encodeURI(uri).replace(/%25/g, '%');

/**
 * PDF viewer with the logged-in staff's name + mobile printed on every page
 * (unless `watermark` is false). The mark is written into a temporary copy, so
 * it scrolls and zooms with the page; the copy is deleted when the viewer closes.
 */
export const StaffPdf = ({source, spinnerColor, watermark = true, style, ...rest}: Props) => {
  const staffMark = useStaffMark();
  const mark = watermark ? staffMark : '';
  const [view, setView] = useState<{uri: string; stamped: boolean} | null>(null);
  // Headers / callbacks are new objects on every render — they must not restart the download
  const latest = useRef({headers: source.headers, onError: rest.onError});
  latest.current = {headers: source.headers, onError: rest.onError};

  useEffect(() => {
    let active = true;
    const name = `staff-pdf-${Date.now()}-${Math.random().toString(36).slice(2)}.pdf`;
    const file = new File(Paths.cache, name);

    const open = async () => {
      setView(null);
      try {
        await File.downloadFileAsync(safeUrl(source.uri), file, {
          headers: latest.current.headers,
          idempotent: true,
        });
        if (!active) return;

        // Password-protected / damaged files can't be rewritten → null
        const stamped = mark
          ? await file
              .bytes()
              .then(bytes => stampPdf(bytes, mark))
              .catch(() => null)
          : null;
        if (!active) return;

        if (stamped) file.write(stamped);
        setView({uri: file.uri, stamped: !!stamped});
      } catch (e: any) {
        if (active) latest.current.onError?.(e);
      } finally {
        if (!active) remove(file);
      }
    };
    open();

    return () => {
      active = false;
      remove(file);
    };
  }, [source.uri, mark]);

  if (!view) {
    return (
      <View style={[{flex: 1, alignItems: 'center', justifyContent: 'center'}, style]}>
        <ActivityIndicator color={spinnerColor} />
      </View>
    );
  }

  return (
    <>
      <Pdf {...rest} style={style} source={{uri: view.uri}} />
      {/* If the mark could not be written into the file, show it on screen instead */}
      {view.stamped ? null : <Watermark text={mark} />}
    </>
  );
};
