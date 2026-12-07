import { NextRequest, NextResponse } from 'next/server';
import { requireCallingSession } from '@/lib/calling-auth';
import { getRecordingsBucket, getSupabaseServerClient, sbCheck } from '@/lib/supabase';

const MAX_AUDIO_BYTES = 50 * 1024 * 1024; // 50 MB (matches original server.js multer limit)

export async function POST(req: NextRequest) {
  const auth = await requireCallingSession(req);
  if ('error' in auth) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get('recording');
    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'No audio recording file uploaded' },
        { status: 400 }
      );
    }

    if (file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Audio recording exceeds 50 MB limit' },
        { status: 413 }
      );
    }

    const supabase = getSupabaseServerClient();
    const bucketName = getRecordingsBucket();
    const originalName = file.name || 'recording.mp3';
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `calls/${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const uploadRes = await supabase.storage
      .from(bucketName)
      .upload(storagePath, buffer, {
        contentType: file.type || 'audio/mpeg',
        upsert: false,
      });

    sbCheck('storage.upload(recordings)', uploadRes);

    const { data: pubData } = supabase.storage.from(bucketName).getPublicUrl(storagePath);
    const publicUrl = pubData?.publicUrl || '';
    if (!publicUrl) {
      throw new Error('Failed to generate public URL for uploaded recording.');
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      storagePath,
      filename: originalName,
      size: file.size,
    });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 }
    );
  }
}
