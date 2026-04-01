export async function uploadChunksWithConcurrency(
  file,
  md5,
  chunkSize,
  chunksToUpload,
  uploadedChunks,
) {
  // Helper function to calculate chunk offset based on chunk index
  const getChunkOffset = (index) => index * chunkSize;

  // Helper function to upload a single chunk
  const uploadChunk = async (chunkIndex) => {
    const offset = getChunkOffset(chunkIndex);
    const chunk = file.slice(offset, offset + chunkSize);

    const formData = new FormData();
    formData.append("file", chunk);
    formData.append("fileMD5", md5);
    formData.append("chunkIndex", chunkIndex);
    formData.append("totalChunks", Math.ceil(file.size / chunkSize));

    // Simulate an API call to upload the chunk
    // Here you would replace this with an actual upload request, like fetch or axios
    try {
      const response = await fetch("/upload-endpoint", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to upload chunk ${chunkIndex}`);
      }
      console.log(`Chunk ${chunkIndex} uploaded successfully`);
      return chunkIndex;
    } catch (error) {
      console.error(`Error uploading chunk ${chunkIndex}:`, error);
      throw error;
    }
  };

  // To limit concurrency, we need to handle chunks in batches.
  const maxConcurrency = 3; // Max number of concurrent uploads at any given time.
  const queue = [];
  const uploaded = new Set(uploadedChunks);

  // Process the chunks that need to be uploaded.
  for (let i = 0; i < chunksToUpload; i++) {
    if (!uploaded.has(i)) {
      queue.push(i); // Add chunk index to the queue for uploading
    }
  }

  // Function to handle the concurrent uploads
  const processQueue = async () => {
    const results = [];
    const promises = [];

    while (queue.length > 0) {
      // Check how many concurrent uploads we can handle
      const chunkIndex = queue.shift();
      const uploadPromise = uploadChunk(chunkIndex);

      // Add upload promise to the list of concurrent promises
      promises.push(uploadPromise);

      // Wait for one to finish and then proceed with the next chunk in the queue
      if (promises.length >= maxConcurrency) {
        const finished = await Promise.race(promises);
        results.push(finished);
        promises.splice(promises.indexOf(finished), 1); // Remove finished promise
      }
    }

    // Wait for any remaining uploads to finish
    if (promises.length > 0) {
      const finished = await Promise.all(promises);
      results.push(...finished);
    }

    return results;
  };

  // Start processing the queue
  try {
    const uploadedChunks = await processQueue();
    console.log("All chunks uploaded:", uploadedChunks);
  } catch (error) {
    console.error("Error during chunk upload:", error);
  }
}
