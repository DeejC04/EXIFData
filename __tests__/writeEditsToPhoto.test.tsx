import { readFileSync } from 'node:fs'
import piexif from 'piexifjs'
import { expect, test } from 'vitest'
import { RollPhoto } from '@/app/types/types'
import { fileToDataUrl, writeEditsToPhoto } from '@/lib/exif'

test('Check if edits are written to the photo', async () => {
  const bytes = readFileSync('__tests__/fixtures/with-exif.jpg');
  const photo: RollPhoto = {
    id: 'test-id',
    file: new File([bytes], 'with-exif.jpg', { type: 'image/jpeg' }),
    existingValues: {},
    edits: { cameraMake: 'Nikon', lens: '50mm f/1.4' },
  };

  const blob = await writeEditsToPhoto(photo);
  const exifObj = piexif.load(await fileToDataUrl(blob));

  expect(exifObj['0th']?.[piexif.ImageIFD.Make]).toBe('Nikon');
  expect(exifObj.Exif?.[piexif.ExifIFD.LensModel]).toBe('50mm f/1.4');
})
