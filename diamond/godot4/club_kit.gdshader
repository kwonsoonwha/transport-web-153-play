shader_type canvas_item;
render_mode unshaded;

// The PixelLab atlases use indigo for offense and crimson for defense.
// Work from the original texel, never from the already modulated HUD colors.
uniform vec3 offense : source_color;
uniform vec3 defense : source_color;

vec3 dye(vec3 cloth, float shade) {
    // Keep the painted folds and specular helmet highlights.
    return mix(cloth * shade, vec3(1.0), 0.28 * smoothstep(0.80, 1.0, shade));
}

// The vertex marker separates the two clubs even on the same sized
// sheets. Restore the original light before shading the attacking sprite.
varying float attack_light;
void vertex() {
    attack_light = (COLOR.b == 0.0 && COLOR.r == COLOR.g) ? COLOR.r : 0.0;
}

void fragment() {
    ivec2 atlas = textureSize(TEXTURE, 0);
    bool plate = atlas.y == 256 && (atlas.x == 256 || atlas.x == 2304 || atlas.x == 2816);
    bool field = atlas == ivec2(1152,576) || atlas == ivec2(1024,896);
    if ((plate || field) && COLOR.a > 0.0) {
        vec3 p = texture(TEXTURE, UV).rgb;
        // Keep white trousers, blue-grey shadows, leather, skin and wood.
        if (attack_light > 0.0) {
            COLOR.rgb = p * attack_light;
            if (p.b > 0.14 && p.r < p.b * 0.50 && p.g < p.b * 0.78 && p.b > p.g + 0.10) {
                COLOR.rgb = dye(offense, p.b) * attack_light;
            }
        } else if (p.r > 0.18 && p.g < p.r * 0.32 && p.g - p.b < p.r * 0.145 && p.b < p.r * 0.62) {
            COLOR.rgb = dye(defense, p.r);
        }
    }
}
