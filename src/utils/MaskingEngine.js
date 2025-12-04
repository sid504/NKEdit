/**
 * MaskingEngine - AI-powered and manual masking tools
 * Handles subject detection, background isolation, skin tone detection,
 * and custom selections (luma, chroma)
 */

export class MaskingEngine {
    constructor() {
        this.canvas = document.createElement('canvas')
        this.ctx = this.canvas.getContext('2d', { willReadFrequently: true })
    }

    /**
     * Extract video frame to canvas for processing
     */
    async extractFrame(videoElement) {
        if (!videoElement || videoElement.readyState < 2) {
            throw new Error('Video not ready for frame extraction')
        }

        this.canvas.width = videoElement.videoWidth
        this.canvas.height = videoElement.videoHeight
        this.ctx.drawImage(videoElement, 0, 0)

        return {
            width: this.canvas.width,
            height: this.canvas.height,
            imageData: this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height)
        }
    }

    /**
     * AI-Powered Subject Detection (Simulated)
     * In production, this would call TensorFlow.js BodyPix or MediaPipe
     */
    async detectSubject(videoElement) {
        const frame = await this.extractFrame(videoElement)

        // Simulated AI detection - creates center-weighted mask
        // Real implementation would use: await bodyPix.segmentPerson(videoElement)
        const mask = this.createSimulatedSubjectMask(frame)

        return {
            type: 'subject',
            width: frame.width,
            height: frame.height,
            data: mask,
            confidence: 0.85 // Simulated
        }
    }

    /**
     * Detect background (inverse of subject)
     */
    async detectBackground(videoElement) {
        const subjectMask = await this.detectSubject(videoElement)
        return {
            ...subjectMask,
            type: 'background',
            data: this.invertMask(subjectMask.data)
        }
    }

    /**
     * AI-Powered Skin Tone Detection (Simulated)
     * In production: Use face detection + skin color analysis
     */
    async detectSkinTones(videoElement) {
        const frame = await this.extractFrame(videoElement)

        // Detect skin tones using HSV color range
        const mask = this.createSkinToneMask(frame)

        return {
            type: 'skin',
            width: frame.width,
            height: frame.height,
            data: mask,
            confidence: 0.78
        }
    }

    /**
     * Create luma-based mask
     */
    createLumaMask(videoElement, minLuma = 0, maxLuma = 255) {
        const frame = this.extractFrameSync(videoElement)
        const { width, height, imageData } = frame
        const mask = new Uint8Array(width * height)

        for (let i = 0; i < imageData.data.length; i += 4) {
            const r = imageData.data[i]
            const g = imageData.data[i + 1]
            const b = imageData.data[i + 2]

            // Calculate luminance
            const luma = 0.299 * r + 0.587 * g + 0.114 * b

            const pixelIndex = i / 4
            mask[pixelIndex] = (luma >= minLuma && luma <= maxLuma) ? 255 : 0
        }

        return {
            type: 'luma',
            width,
            height,
            data: mask,
            params: { minLuma, maxLuma }
        }
    }

    /**
     * Create chroma key mask (green screen, etc.)
     */
    createChromaMask(videoElement, targetColor, tolerance = 30) {
        const frame = this.extractFrameSync(videoElement)
        const { width, height, imageData } = frame
        const mask = new Uint8Array(width * height)

        const targetR = targetColor.r
        const targetG = targetColor.g
        const targetB = targetColor.b

        for (let i = 0; i < imageData.data.length; i += 4) {
            const r = imageData.data[i]
            const g = imageData.data[i + 1]
            const b = imageData.data[i + 2]

            // Calculate color distance
            const distance = Math.sqrt(
                Math.pow(r - targetR, 2) +
                Math.pow(g - targetG, 2) +
                Math.pow(b - targetB, 2)
            )

            const pixelIndex = i / 4
            mask[pixelIndex] = distance <= tolerance ? 255 : 0
        }

        return {
            type: 'chroma',
            width,
            height,
            data: mask,
            params: { targetColor, tolerance }
        }
    }

    // ========== Mask Operations ==========

    /**
     * Refine mask with feather, expand, contract
     */
    refineMask(mask, options = {}) {
        const { feather = 0, expand = 0, contract = 0 } = options

        let refinedMask = new Uint8Array(mask.data)

        // Expand/Contract
        if (expand > 0) {
            refinedMask = this.dilate(refinedMask, mask.width, mask.height, expand)
        } else if (contract > 0) {
            refinedMask = this.erode(refinedMask, mask.width, mask.height, contract)
        }

        // Feather (gaussian blur)
        if (feather > 0) {
            refinedMask = this.gaussianBlur(refinedMask, mask.width, mask.height, feather)
        }

        return {
            ...mask,
            data: refinedMask
        }
    }

    /**
     * Combine multiple masks
     */
    combineMasks(masks, operation = 'AND') {
        if (masks.length === 0) return null
        if (masks.length === 1) return masks[0]

        const width = masks[0].width
        const height = masks[0].height
        const combined = new Uint8Array(width * height)

        for (let i = 0; i < combined.length; i++) {
            let value = masks[0].data[i]

            for (let j = 1; j < masks.length; j++) {
                switch (operation) {
                    case 'AND':
                        value = Math.min(value, masks[j].data[i])
                        break
                    case 'OR':
                        value = Math.max(value, masks[j].data[i])
                        break
                    case 'SUBTRACT':
                        value = Math.max(0, value - masks[j].data[i])
                        break
                }
            }

            combined[i] = value
        }

        return {
            type: 'combined',
            width,
            height,
            data: combined
        }
    }

    /**
     * Invert mask
     */
    invertMask(maskData) {
        const inverted = new Uint8Array(maskData.length)
        for (let i = 0; i < maskData.length; i++) {
            inverted[i] = 255 - maskData[i]
        }
        return inverted
    }

    // ========== Helper Functions ==========

    extractFrameSync(videoElement) {
        this.canvas.width = videoElement.videoWidth
        this.canvas.height = videoElement.videoHeight
        this.ctx.drawImage(videoElement, 0, 0)

        return {
            width: this.canvas.width,
            height: this.canvas.height,
            imageData: this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height)
        }
    }

    /**
     * Simulated subject detection (center-weighted ellipse)
     */
    createSimulatedSubjectMask(frame) {
        const { width, height } = frame
        const mask = new Uint8Array(width * height)

        const centerX = width / 2
        const centerY = height / 2
        const radiusX = width * 0.3
        const radiusY = height * 0.4

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const dx = (x - centerX) / radiusX
                const dy = (y - centerY) / radiusY
                const distance = Math.sqrt(dx * dx + dy * dy)

                // Smooth falloff
                const value = Math.max(0, 255 * (1 - Math.min(1, distance)))
                mask[y * width + x] = value
            }
        }

        return mask
    }

    /**
     * Skin tone detection using HSV color space
     */
    createSkinToneMask(frame) {
        const { width, height, imageData } = frame
        const mask = new Uint8Array(width * height)

        for (let i = 0; i < imageData.data.length; i += 4) {
            const r = imageData.data[i] / 255
            const g = imageData.data[i + 1] / 255
            const b = imageData.data[i + 2] / 255

            const { h, s, v } = this.rgbToHsv(r, g, b)

            // Skin tone range (approximate)
            const isSkin = (h >= 0 && h <= 50) && (s >= 0.1 && s <= 0.7) && (v >= 0.2 && v <= 1.0)

            const pixelIndex = i / 4
            mask[pixelIndex] = isSkin ? 255 : 0
        }

        return mask
    }

    rgbToHsv(r, g, b) {
        const max = Math.max(r, g, b)
        const min = Math.min(r, g, b)
        const delta = max - min

        let h = 0
        if (delta !== 0) {
            if (max === r) h = ((g - b) / delta) % 6
            else if (max === g) h = (b - r) / delta + 2
            else h = (r - g) / delta + 4
            h *= 60
            if (h < 0) h += 360
        }

        const s = max === 0 ? 0 : delta / max
        const v = max

        return { h, s, v }
    }

    /**
     * Morphological dilation (expand)
     */
    dilate(mask, width, height, iterations = 1) {
        let result = new Uint8Array(mask)

        for (let iter = 0; iter < iterations; iter++) {
            const temp = new Uint8Array(result)

            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    const idx = y * width + x
                    const maxVal = Math.max(
                        result[idx],
                        result[idx - 1], result[idx + 1],
                        result[idx - width], result[idx + width]
                    )
                    temp[idx] = maxVal
                }
            }

            result = temp
        }

        return result
    }

    /**
     * Morphological erosion (contract)
     */
    erode(mask, width, height, iterations = 1) {
        let result = new Uint8Array(mask)

        for (let iter = 0; iter < iterations; iter++) {
            const temp = new Uint8Array(result)

            for (let y = 1; y < height - 1; y++) {
                for (let x = 1; x < width - 1; x++) {
                    const idx = y * width + x
                    const minVal = Math.min(
                        result[idx],
                        result[idx - 1], result[idx + 1],
                        result[idx - width], result[idx + width]
                    )
                    temp[idx] = minVal
                }
            }

            result = temp
        }

        return result
    }

    /**
     * Simple gaussian blur for feathering
     */
    gaussianBlur(mask, width, height, radius) {
        // Simplified box blur (approximation)
        const result = new Uint8Array(mask)
        const temp = new Uint8Array(mask.length)

        const kernelSize = radius * 2 + 1

        // Horizontal pass
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let sum = 0
                let count = 0

                for (let kx = -radius; kx <= radius; kx++) {
                    const sx = x + kx
                    if (sx >= 0 && sx < width) {
                        sum += mask[y * width + sx]
                        count++
                    }
                }

                temp[y * width + x] = sum / count
            }
        }

        // Vertical pass
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let sum = 0
                let count = 0

                for (let ky = -radius; ky <= radius; ky++) {
                    const sy = y + ky
                    if (sy >= 0 && sy < height) {
                        sum += temp[sy * width + x]
                        count++
                    }
                }

                result[y * width + x] = sum / count
            }
        }

        return result
    }
}

export default new MaskingEngine()
