export const RECORDING_MIME_TYPES = [
  "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
  "video/mp4;codecs=avc1,mp4a.40.2",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm;codecs=vp8",
  "video/webm",
];

export type VideoShareProblem = { title: string; description: string };

export async function prepareShareVideo(blob: Blob): Promise<File> {
  const { Input, BlobSource, MP4, WEBM, Output, BufferTarget, Mp4OutputFormat, Conversion, canEncodeAudio, AudioBufferSource, Quality } = await import("mediabunny");
  const input = new Input({ source: new BlobSource(blob), formats: [MP4, WEBM] });
  try {
    const audio = await input.getPrimaryAudioTrack();
    const transcodeAudio = audio && await audio.getCodec() !== "aac";
    if (transcodeAudio && !await canEncodeAudio("aac")) {
      const { registerAacEncoder } = await import("@mediabunny/aac-encoder");
      registerAacEncoder();
    }
    const output = new Output({ format: new Mp4OutputFormat({ fastStart: "in-memory" }), target: new BufferTarget() });
    // Decode the short recording's audio independently of the video pipeline. This avoids
    // buffering/backpressure stalls when copying video while transcoding Opus audio.
    const decodedAudio = transcodeAudio
      ? await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await blob.arrayBuffer())
      : null;
    const conversion = await Conversion.init({ input, output, tracks: "primary", video: { codec: "avc" }, audio: decodedAudio ? { discard: true } : { codec: "aac" }, composable: !!decodedAudio });
    if (!conversion.isValid || conversion.discardedTracks.some(({ track }) => !(decodedAudio && track.isAudioTrack()))) {
      await conversion.cancel();
      throw new Error("This device cannot prepare an H.264/AAC MP4 without losing a track");
    }
    if (decodedAudio) {
      const source = new AudioBufferSource({ codec: "aac", quality: new Quality({ bitrate: 128000 }) });
      output.addAudioTrack(source);
      await output.start();
      await Promise.all([conversion.execute(), source.add(decodedAudio).then(() => source.close())]);
      await output.finalize();
    } else {
      await conversion.execute();
    }
    return new File([output.target.buffer!], `FGS-Taipei-Exam-2026-${Date.now()}.mp4`, { type: "video/mp4" });
  } finally {
    input.dispose();
  }
}

export function videoShareProblem(error: unknown): VideoShareProblem {
  switch ((error as { name?: string })?.name) {
    case "NotAllowedError":
      return { title: "系統未允許這次影片分享", description: "請返回本頁，再按一次「分享錄影」。若仍被阻擋，可先儲存 MP4，再從 LINE 選取影片。" };
    case "InvalidStateError":
      return { title: "另一個分享視窗尚未結束", description: "請關閉先前的分享視窗，再按一次「分享錄影」。" };
    case "DataError":
      return { title: "影片未能交給分享 App", description: "請重新嘗試，或先儲存 MP4，再從 LINE 的相簿或檔案選取影片。" };
    case "TypeError":
      return { title: "系統未接受這次影片附件", description: "可先儲存 MP4，再從 LINE 的相簿或檔案選取影片。" };
    default:
      return { title: "影片分享未完成", description: "請重新嘗試，或先儲存 MP4，再從 LINE 選取影片分享。" };
  }
}
