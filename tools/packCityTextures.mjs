// Offline build: run from the project root with sharp installed and basisu on PATH.
// First argument: directory containing the matching Poly Haven <scan>-ao.jpg files.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const wembley = {
  paving: 'concrete_pavement', asphalt: 'asphalt_02', brick_red: 'red_brick',
  brick_buff: 'yellow_brick', brick_grey: 'white_sandstone_bricks',
  render: 'plastered_wall', concrete: 'concrete_wall_001', panels: 'concrete_panels',
  stone: 'large_sandstone_blocks_01'
};
const transit = ['gravel_stones', 'terrazzo_tiles', 'long_white_tiles', 'rubber_tiles', 'concrete_floor_02'];
const directory = mkdtempSync(join(tmpdir(), 'ldn19-orm-'));
const root = 'assets/textures';
const grey = file => sharp(file).greyscale().raw().toBuffer();
const data = ['-linear', '-uastc', '-uastc_level', '2', '-uastc_rdo_l', '1'];

async function pack(name) {
  const scan = wembley[name];
  const file = suffix => scan ? `${root}/wembley/${name}_${suffix}.jpg` : `${root}/transit/${name}_${suffix}_1k.jpg`;
  const [ao, rough, height] = await Promise.all([
    grey(join(process.argv[2], `${scan ?? name}-ao.jpg`)), grey(file('rough')), scan && grey(file('disp'))
  ]);
  const width = name === 'paving' ? 2048 : 1024;
  if ([ao, rough, height].some(channel => channel && channel.length !== width * width)) throw new Error(`Wrong source size for ${name}`);
  // All scans are dielectrics. Leave blue at zero, even on the stone and rainscreen finishes.
  const channels = height ? 4 : 3;
  const pixels = Buffer.alloc(ao.length * channels);
  for (let i = 0, j = 0; i < ao.length; i++, j += channels) {
    pixels[j] = ao[i];
    pixels[j + 1] = rough[i];
    if (height) pixels[j + 3] = height[i];
  }
  const orm = join(directory, 'orm.png');
  await sharp(pixels, { raw: { width, height: width, channels } }).png().toFile(orm);
  for (let size = 512; size <= width; size *= 2) {
    const encode = (input, suffix, options) => execFileSync('basisu', [
      '-ktx2', '-mipmap', '-y_flip', '-resample', String(size), String(size), ...options,
      '-file', input, '-output_file', `${root}/city/${name}${suffix}-${size}.ktx2`
    ]);
    encode(file('diff'), '', ['-q', size === 2048 ? '220' : '180']);
    encode(file(scan ? 'nor' : 'nor_gl'), '-nor', [...data, '-mip_renorm']);
    encode(orm, '-orm', data);
  }
}

try {
  for (const name of [...Object.keys(wembley), ...transit]) await pack(name);
} finally {
  rmSync(directory, { recursive: true });
}
