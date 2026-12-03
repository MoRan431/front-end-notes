// chunksToUpload 是从 0 开始扫描的分片数；uploadedChunks 由服务端返回。
export async function uploadChunksWithConcurrency(file, md5, chunkSize, chunksToUpload, uploadedChunks) {
  if (!Number.isSafeInteger(chunkSize) || chunkSize <= 0) {
    throw new RangeError("chunkSize 必须是正整数");
  }
  const totalChunks = Math.ceil(file.size / chunkSize);
  if (!Number.isSafeInteger(chunksToUpload) || chunksToUpload < 0 || chunksToUpload > totalChunks) {
    throw new RangeError("待扫描数量超出文件分片范围");
  }

  const uploaded = new Set(uploadedChunks);
  const pending = [];
  for (let index = 0; index < chunksToUpload; index++) {
    if (!uploaded.has(index)) pending.push(index);
  }

  let next = 0;
  let failure;
  let stopped = false;
  async function worker() {
    while (!stopped && next < pending.length) {
      const index = pending[next++];
      try {
        const start = index * chunkSize;
        const body = new FormData();
        body.append("file", file.slice(start, start + chunkSize));
        body.append("fileMD5", md5);
        body.append("chunkIndex", String(index));
        body.append("totalChunks", String(totalChunks));
        const response = await fetch("/upload-endpoint", { method: "POST", body });
        if (!response.ok) throw new Error(`分片 ${index} 上传失败 (HTTP ${response.status})`);
      } catch (error) {
        if (!stopped) failure = error;
        stopped = true;
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(3, pending.length) }, worker));
  if (stopped) throw failure;
  return pending;
}
