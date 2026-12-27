// Keep the one reviewed agent pinned without publishing a workspace identifier.
// This checks a public identifier only. The runtime still needs server credentials.
import { createHash } from 'node:crypto'

export function matchesReviewedAgent(id) {
  return typeof id === 'string' && createHash('sha256').update(id).digest('hex') ===
    '706022104e8410b4e1a9130f7b7059761a0ce565d4db5ee511e344c04047c833'
}
