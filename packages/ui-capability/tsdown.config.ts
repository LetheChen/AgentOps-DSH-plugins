import { clientBundle } from '../../tools/tsdown.client.ts'

export default clientBundle(
  import.meta.dirname,
  'lib/types/index.js',
  'src/client/index.ts',
)
