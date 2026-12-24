const { createApp } = Vue;

createApp({
    data() {
        return {
            image: null,
            fit: 'fit',
            source: null,
            frames: [
                { value: 'fit', preview: 'contain', name: 'Keep all' },
                { value: 'crop', preview: 'cover', name: 'Center crop' },
                { value: 'stretch', preview: 'fill', name: 'Stretch' }
            ],
            fileName: '',
            imgW: 0,
            imgH: 0,
            dragging: false,
            generating: false,
            icons: [],
            zipBusy: false,
            zipError: '',
            fileError: '',
            copied: false,
            copyFailed: false,
            copyTimer: null,
            announcement: '',
            // Every size a Chrome extension can ask for
            sizes: [16, 19, 32, 38, 48, 64, 128, 512, 1024]
        };
    },

    computed: {
        manifestSnippet() {
            const icons = {};
            this.icons.forEach(icon => {
                icons[icon.size] = 'icons/' + icon.size + '.png';
            });
            return JSON.stringify({ icons: icons }, null, 2);
        },
        sizeBanner() {
            if (!this.image) return null;
            const w = this.imgW, h = this.imgH;
            if (w === 1024 && h === 1024) return null;
            if (w !== h) {
                const guide = {
                    fit: "The full image stays visible. Empty space will be transparent.",
                    crop: "The edges will be trimmed to a square around the center.",
                    stretch: "This can distort the image by changing its proportions."
                };
                return { tone: this.fit === 'stretch' ? 'warn' : 'note', text: guide[this.fit] };
            }
            if (w < 1024) {
                return {
                    tone: 'warn',
                    text: 'The larger icons may look soft. Use a 1024 × 1024 source for sharper results.'
                };
            }
            return {
                tone: 'note',
                text: 'Your picture is ' + w + ' × ' + h + ', bigger than needed, which is great. Every size is scaled down from it.'
            };
        }
    },

    methods: {
        announce(msg) {
            this.announcement = '';
            this.$nextTick(() => { this.announcement = msg; });
        },

        // ---------- file intake ----------
        onFileChange(event) {
            const file = event.target.files[0];
            if (file && file.type.match('image.*')) {
                this.acceptFile(file);
            } else if (file) {
                this.rejectFile();
            }
        },
        onDrop(event) {
            this.dragging = false;
            const file = event.dataTransfer.files[0];
            if (file && file.type.match('image.*')) {
                this.acceptFile(file);
            } else if (file) {
                this.rejectFile();
            }
        },
        // The accept attribute only filters the click-to-choose picker, drag and
        // drop ignores it, so a dropped PDF or zip has to be answered here.
        rejectFile() {
            this.fileError = 'That file is not a picture we can use. Pick a PNG, JPG, or WEBP.';
            this.announce(this.fileError);
            if (this.$refs.fileInput) this.$refs.fileInput.value = '';
        },
        acceptFile(file) {
            this.fileName = file.name;
            this.fit = 'fit';
            this.fileError = '';
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    this.source = img;
                    this.imgW = img.width;
                    this.imgH = img.height;
                    this.image = e.target.result;
                    this.icons = [];
                    this.zipError = '';
                    this.$nextTick(() => document.getElementById('h-pick').focus());
                    this.generate();
                };
                img.onerror = () => {
                    this.fileError = 'That file could not be read as a picture. Try a PNG, JPG, or WEBP.';
                    this.announce(this.fileError);
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        },

        // ---------- generate ----------
        async generate() {
            if (!this.source || this.generating) return;
            this.generating = true;
            this.zipError = '';
            this.fileError = '';
            // Let the new framing control paint before drawing the nine canvases.
            await new Promise(resolve => setTimeout(resolve, 20));
            const img = this.source;
            try {
                this.icons = this.sizes.map(size => {
                    const canvas = document.createElement('canvas');
                    canvas.width = size;
                    canvas.height = size;
                    const ctx = canvas.getContext('2d');
                    ctx.imageSmoothingEnabled = true;
                    ctx.imageSmoothingQuality = 'high';
                    const edge = this.fit === 'crop' ? Math.min(img.width, img.height) : Math.max(img.width, img.height);
                    const width = this.fit === 'stretch' ? size : size * img.width / edge;
                    const height = this.fit === 'stretch' ? size : size * img.height / edge;
                    ctx.drawImage(img, (size - width) / 2, (size - height) / 2, width, height);
                    return { size, dataUrl: canvas.toDataURL('image/png') };
                });
                this.announce('All ' + this.icons.length + ' sizes are ready to download.');
            } catch {
                this.icons = [];
                this.fileError = 'Couldn’t create these icons. Try a smaller picture.';
                this.announce(this.fileError);
            } finally {
                this.generating = false;
            }
        },

        // ---------- download all as zip ----------
        async downloadAll() {
            if (!this.icons.length || this.zipBusy) return;
            if (typeof JSZip === 'undefined') {
                this.zipError = 'The zip helper could not load, you can still download each size on its own above.';
                this.announce(this.zipError);
                return;
            }
            this.zipBusy = true;
            this.zipError = '';
            try {
                const zip = new JSZip();
                this.icons.forEach(icon => {
                    zip.file(icon.size + '.png', icon.dataUrl.split(',')[1], { base64: true });
                });
                const blob = await zip.generateAsync({ type: 'blob' });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'extension-icons.zip';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(url), 4000);
                this.announce('Zip downloaded, all ' + this.icons.length + ' sizes in one file.');
            } catch (e) {
                this.zipError = 'Could not build the zip, you can still download each size on its own above.';
                this.announce(this.zipError);
            }
            this.zipBusy = false;
        },

        // ---------- copy manifest snippet ----------
        selectCode() {
            const pre = this.$refs.codePre;
            if (!pre) return;
            const range = document.createRange();
            range.selectNodeContents(pre);
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
        },
        markCopied() {
            this.copied = true;
            this.copyFailed = false;
            this.announce('Snippet copied to clipboard.');
            if (this.copyTimer) clearTimeout(this.copyTimer);
            this.copyTimer = setTimeout(() => { this.copied = false; }, 2000);
        },
        async copyManifest() {
            if (!this.icons.length) return;
            const text = this.manifestSnippet;
            try {
                await Promise.race([
                    navigator.clipboard.writeText(text),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 1500))
                ]);
                this.markCopied();
            } catch (e) {
                this.selectCode();
                let ok = false;
                try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
                if (ok) {
                    this.markCopied();
                } else {
                    this.copyFailed = true;
                    this.announce('Copy didn’t work. The snippet is selected, press Control C or Command C.');
                }
            }
        },

        // ---------- reset ----------
        reset() {
            this.image = null;
            this.source = null;
            this.fileName = '';
            this.imgW = 0;
            this.imgH = 0;
            this.icons = [];
            this.zipError = '';
            this.fileError = '';
            this.copied = false;
            this.copyFailed = false;
            if (this.copyTimer) clearTimeout(this.copyTimer);
            if (this.$refs.fileInput) this.$refs.fileInput.value = '';
            this.$nextTick(() => this.$refs.fileInput?.focus());
            this.announce('Picture removed. Pick a new one to start over.');
        }
    }
}).mount('#main-content');
