'use client'
import PanelError from '@/components/panel/PanelError'
export default function Error(props: { error: Error & { digest?: string }; unstable_retry: () => void }) { return <PanelError {...props} home="/dashboard" /> }
