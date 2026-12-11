// 3D models for the studio. All come from the Khronos glTF Sample Assets
// (https://github.com/KhronosGroup/glTF-Sample-Assets), re-encoded with
// glTF-Transform (WebP textures at 1024 px, meshopt geometry). Licenses are
// the ones in each model's metadata.json; CC BY 4.0 needs the credit shown in
// the studio and in the README.

export interface StudioModel {
  id: string
  label: string
  file: string
  /** Materials that take the current color. Empty list: every material. */
  primary: string[]
  /** Materials that take the previous color, as an accent. */
  accent: string[]
  credit: string
  license: 'CC0 1.0' | 'CC BY 4.0'
  source: string
}

const SRC = 'https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/'

export const STUDIO_MODELS: StudioModel[] = [
  {
    id: 'sofa',
    label: 'Velvet sofa',
    file: 'GlamVelvetSofa.glb',
    primary: [
      'GlamVelvetSofa_fabric_champagne',
      'GlamVelvetSofa_fabric_navy',
      'GlamVelvetSofa_fabric_gray',
      'GlamVelvetSofa_fabric_black',
      'GlamVelvetSofa_fabric_palepink',
    ],
    accent: ['GlamVelvetSofa_feet'],
    credit: 'Eric Chadwick',
    license: 'CC BY 4.0',
    source: `${SRC}GlamVelvetSofa`,
  },
  {
    id: 'chair',
    label: 'Lounge chair',
    file: 'SheenChair.glb',
    primary: ['fabric Mystere Mango Velvet', 'fabric Mystere Peacock Velvet'],
    accent: [],
    credit: 'Eric Chadwick',
    license: 'CC0 1.0',
    source: `${SRC}SheenChair`,
  },
  {
    id: 'pouf',
    label: 'Silk pouf',
    file: 'SpecularSilkPouf.glb',
    primary: ['shot silk'],
    accent: [],
    credit: 'Eric Chadwick',
    license: 'CC BY 4.0',
    source: `${SRC}SpecularSilkPouf`,
  },
  {
    id: 'armchair',
    label: 'Damask armchair',
    file: 'ChairDamaskPurplegold.glb',
    primary: ['fabric'],
    accent: [],
    credit: 'Eric Chadwick',
    license: 'CC BY 4.0',
    source: `${SRC}ChairDamaskPurplegold`,
  },
  {
    id: 'sneaker',
    label: 'Sneaker',
    file: 'MaterialsVariantsShoe.glb',
    primary: [],
    accent: [],
    credit: 'Shopify',
    license: 'CC BY 4.0',
    source: `${SRC}MaterialsVariantsShoe`,
  },
  {
    id: 'car',
    label: 'Toy car',
    file: 'ToyCar.glb',
    primary: ['ToyCar'],
    accent: ['Fabric'],
    credit: 'Guido Odendahl and Eric Chadwick',
    license: 'CC0 1.0',
    source: `${SRC}ToyCar`,
  },
  {
    id: 'teacup',
    label: 'Teacup',
    file: 'DiffuseTransmissionTeacup.glb',
    primary: ['tea_cup'],
    accent: ['tea_saucer'],
    credit: 'Poly Haven and Eric Chadwick',
    license: 'CC0 1.0',
    source: `${SRC}DiffuseTransmissionTeacup`,
  },
  {
    id: 'bottle',
    label: 'Water bottle',
    file: 'WaterBottle.glb',
    primary: [],
    accent: [],
    credit: 'Microsoft',
    license: 'CC0 1.0',
    source: `${SRC}WaterBottle`,
  },
]
