// Mock Storage Service - Converts files to data URLs for localStorage
const SIMULATED_UPLOAD_DELAY = 500;

export const StorageService = {
  async uploadFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async () => {
        // Simulate upload delay
        await new Promise(r => setTimeout(r, SIMULATED_UPLOAD_DELAY));
        console.log(`✓ Uploaded file: ${file.name}`);
        // Return the data URL (works in localStorage and offline)
        resolve(reader.result);
      };
      
      reader.onerror = () => {
        console.error(`Failed to read file: ${file.name}`);
        reject(new Error(`Failed to read file: ${file.name}`));
      };
      
      reader.readAsDataURL(file);
    });
  }
};
