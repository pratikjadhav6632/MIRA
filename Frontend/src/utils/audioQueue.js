class AudioQueue {
  constructor() {
    this.queue = [];
    this.isPlaying = false;
    this.currentAudio = null;
    this.onPlayStart = null;
    this.onPlayEnd = null;
  }

  addChunk(base64Audio) {
    this.queue.push(base64Audio);
    this.playNext();
  }

  async playNext() {
    if (this.isPlaying || this.queue.length === 0) return;

    this.isPlaying = true;
    if (this.onPlayStart) this.onPlayStart();

    const base64Audio = this.queue.shift();
    const audioData = `data:audio/mp3;base64,${base64Audio}`;
    
    this.currentAudio = new Audio(audioData);
    
    this.currentAudio.onended = () => {
      this.isPlaying = false;
      this.currentAudio = null;
      
      if (this.queue.length > 0) {
        this.playNext();
      } else {
        if (this.onPlayEnd) this.onPlayEnd();
      }
    };

    try {
      await this.currentAudio.play();
    } catch (e) {
      console.error("Error playing audio chunk:", e);
      this.isPlaying = false;
      this.currentAudio = null;
      this.playNext();
    }
  }

  stopAndClear() {
    this.queue = [];
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio.currentTime = 0;
      this.currentAudio = null;
    }
    this.isPlaying = false;
    if (this.onPlayEnd) this.onPlayEnd();
  }
}

export default new AudioQueue();
