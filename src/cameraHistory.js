export class CameraHistory {
  constructor(post) {
    this.post = post;
    this.pending = false;
  }

  // Reset immediately, but never twice before the next frame.
  cut() {
    if (!this.pending) this.post?.reset();
    this.pending = true;
  }

  beforeRender(environment) {
    const zone = environment?.zone, covered = environment?.covered;
    if (zone !== this.zone || covered !== this.covered) this.cut();
    this.zone = zone;
    this.covered = covered;
    this.pending = false;
  }
}
