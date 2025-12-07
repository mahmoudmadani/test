import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SearchX } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <SearchX className="h-24 w-24 text-primary/50 mb-4" />
      <h1 className="text-4xl md:text-6xl font-bold font-headline mb-4">404 - Page Not Found</h1>
      <p className="text-lg md:text-xl text-muted-foreground mb-8">
        The page you are looking for does not exist or has been moved.
      </p>
      <Button asChild size="lg">
        <Link href="/">Return to Homepage</Link>
      </Button>
    </div>
  )
}
