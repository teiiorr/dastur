import { useState, type ChangeEvent } from 'react';
import { useApp } from '../state.tsx';
import { squarePhoto } from '../lib/photo.ts';

/** Кнопка «Расм юклаш»: камера или галерея, уменьшение на телефоне, фото сразу у всех. */
export function PhotoUpload({ id }: { id: string }) {
  const { T, uploadPhoto, photo, say } = useApp();
  const [busy, setBusy] = useState(false);
  const onPick = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const ok = await uploadPhoto(id, await squarePhoto(file));
      say(ok ? T.saved : T.saveError);
    } catch {
      say(T.saveError);
    }
    setBusy(false);
  };
  return (
    <label className="ig-button photo-btn" data-variant="outline" aria-disabled={busy || undefined}>
      {busy ? T.uploading : photo(id) ? T.changePhoto : T.uploadPhoto}
      <input type="file" accept="image/*" onChange={onPick} disabled={busy} hidden />
    </label>
  );
}
