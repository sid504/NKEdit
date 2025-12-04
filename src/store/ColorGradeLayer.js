/**
 * ColorGradeLayer - Data structure for non-destructive color grading layers
 * Each layer contains adjustments, mask, and blending information
 */

export class ColorGradeLayer {
    constructor(options = {}) {
        this.id = options.id || `layer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        this.name = options.name || 'Color Layer'
        this.enabled = options.enabled !== undefined ? options.enabled : true
        this.opacity = options.opacity !== undefined ? options.opacity : 100
        this.blendMode = options.blendMode || 'normal'

        // Mask configuration
        this.mask = {
            type: options.mask?.type || 'none', // 'none', 'subject', 'background', 'skin', 'luma', 'chroma', 'custom'
            data: options.mask?.data || null, // Uint8Array mask data
            feather: options.mask?.feather || 0,
            opacity: options.mask?.opacity !== undefined ? options.mask.opacity : 100,
            invert: options.mask?.invert || false,
            ...options.mask
        }

        // Color adjustments grouped by category
        this.adjustments = {
            // Basic corrections
            basic: {
                exposure: 0,
                contrast: 0,
                highlights: 0,
                shadows: 0,
                whites: 0,
                blacks: 0,
                saturation: 100,
                vibrance: 0,
                temperature: 0, // -100 to 100 (cool to warm)
                tint: 0, // -100 to 100 (green to magenta)
                ...options.adjustments?.basic
            },

            // 3-way color wheels (Lift, Gamma, Gain)
            wheels: {
                lift: { hue: 0, saturation: 0, brightness: 0 }, // Shadows
                gamma: { hue: 0, saturation: 0, brightness: 0 }, // Midtones
                gain: { hue: 0, saturation: 0, brightness: 0 }, // Highlights
                ...options.adjustments?.wheels
            },

            // RGB and Luma curves
            curves: {
                master: options.adjustments?.curves?.master || [{ x: 0, y: 0 }, { x: 1, y: 1 }],
                red: options.adjustments?.curves?.red || [{ x: 0, y: 0 }, { x: 1, y: 1 }],
                green: options.adjustments?.curves?.green || [{ x: 0, y: 0 }, { x: 1, y: 1 }],
                blue: options.adjustments?.curves?.blue || [{ x: 0, y: 0 }, { x: 1, y: 1 }],
                luma: options.adjustments?.curves?.luma || [{ x: 0, y: 0 }, { x: 1, y: 1 }]
            },

            // HSL (Hue, Saturation, Luminance) per color range
            hsl: {
                red: { hue: 0, saturation: 0, luminance: 0 },
                orange: { hue: 0, saturation: 0, luminance: 0 },
                yellow: { hue: 0, saturation: 0, luminance: 0 },
                green: { hue: 0, saturation: 0, luminance: 0 },
                cyan: { hue: 0, saturation: 0, luminance: 0 },
                blue: { hue: 0, saturation: 0, luminance: 0 },
                purple: { hue: 0, saturation: 0, luminance: 0 },
                magenta: { hue: 0, saturation: 0, luminance: 0 },
                ...options.adjustments?.hsl
            },

            // Creative effects
            creative: {
                lutUrl: null, // URL to LUT file
                lutIntensity: 100,
                vignette: 0,
                vignetteRoundness: 50,
                grain: 0,
                grainSize: 1,
                sharpen: 0,
                ...options.adjustments?.creative
            }
        }
    }

    /**
     * Clone this layer
     */
    clone() {
        return new ColorGradeLayer({
            name: `${this.name} Copy`,
            enabled: this.enabled,
            opacity: this.opacity,
            blendMode: this.blendMode,
            mask: { ...this.mask },
            adjustments: JSON.parse(JSON.stringify(this.adjustments))
        })
    }

    /**
     * Reset all adjustments to default
     */
    reset() {
        this.adjustments.basic = {
            exposure: 0,
            contrast: 0,
            highlights: 0,
            shadows: 0,
            whites: 0,
            blacks: 0,
            saturation: 100,
            vibrance: 0,
            temperature: 0,
            tint: 0
        }

        this.adjustments.wheels = {
            lift: { x: 0, y: 0, luminance: 0 },
            gamma: { x: 0, y: 0, luminance: 0 },
            gain: { x: 0, y: 0, luminance: 0 }
        }

        this.adjustments.curves = {
            master: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
            red: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
            green: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
            blue: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
            luma: [{ x: 0, y: 0 }, { x: 1, y: 1 }]
        }

        this.adjustments.hsl = {
            red: { hue: 0, saturation: 0, luminance: 0 },
            orange: { hue: 0, saturation: 0, luminance: 0 },
            yellow: { hue: 0, saturation: 0, luminance: 0 },
            green: { hue: 0, saturation: 0, luminance: 0 },
            cyan: { hue: 0, saturation: 0, luminance: 0 },
            blue: { hue: 0, saturation: 0, luminance: 0 },
            purple: { hue: 0, saturation: 0, luminance: 0 },
            magenta: { hue: 0, saturation: 0, luminance: 0 }
        }

        this.adjustments.creative = {
            lutUrl: null,
            lutIntensity: 100,
            vignette: 0,
            vignetteRoundness: 50,
            grain: 0,
            grainSize: 1,
            sharpen: 0
        }
    }

    /**
     * Export layer to JSON
     */
    toJSON() {
        return {
            id: this.id,
            name: this.name,
            enabled: this.enabled,
            opacity: this.opacity,
            blendMode: this.blendMode,
            mask: {
                ...this.mask,
                // Don't serialize mask data (too large)
                data: this.mask.data ? '[MaskData]' : null
            },
            adjustments: this.adjustments
        }
    }

    /**
     * Import layer from JSON
     */
    static fromJSON(json) {
        return new ColorGradeLayer(json)
    }
}

/**
 * Preset color grades
 */
export const ColorPresets = {
    CINEMATIC: {
        name: 'Cinematic',
        adjustments: {
            basic: { contrast: 15, saturation: 90, shadows: -10, highlights: -5 },
            creative: { vignette: 15 }
        }
    },

    VIBRANT: {
        name: 'Vibrant',
        adjustments: {
            basic: { contrast: 10, saturation: 130, vibrance: 20 },
            hsl: {
                red: { saturation: 10 },
                blue: { saturation: 15 },
                green: { saturation: 10 }
            }
        }
    },

    MOODY: {
        name: 'Moody',
        adjustments: {
            basic: { exposure: -0.3, contrast: 20, saturation: 80 },
            wheels: {
                lift: { luminance: -10 },
                gamma: { x: -5, y: 5 } // Slight teal in midtones
            },
            creative: { vignette: 25 }
        }
    },

    WARM: {
        name: 'Warm',
        adjustments: {
            basic: { temperature: 20, saturation: 105 },
            wheels: {
                gamma: { x: 10, y: -5 } // Warm orange
            }
        }
    },

    COOL: {
        name: 'Cool',
        adjustments: {
            basic: { temperature: -20, saturation: 95 },
            wheels: {
                gamma: { x: -10, y: 5 } // Cool blue/teal
            }
        }
    },

    FILM: {
        name: 'Film Look',
        adjustments: {
            basic: { contrast: 5, saturation: 90 },
            wheels: {
                lift: { luminance: 5 }, // Lifted blacks
                gain: { luminance: -3 } // Compressed highlights
            },
            creative: { grain: 8, vignette: 10 }
        }
    },

    BLACK_AND_WHITE: {
        name: 'Black & White',
        adjustments: {
            basic: { saturation: 0, contrast: 15 }
        }
    },

    BLEACH_BYPASS: {
        name: 'Bleach Bypass',
        adjustments: {
            basic: { contrast: 25, saturation: 60 },
            wheels: {
                lift: { luminance: 10 }
            }
        }
    }
}

export default ColorGradeLayer
