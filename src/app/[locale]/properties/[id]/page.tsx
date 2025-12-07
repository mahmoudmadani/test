import { Metadata, ResolvingMetadata } from 'next';
import { doc, getDoc } from 'firebase/firestore';
import type { Property } from '@/types';
import { initializeServerApp } from '@/lib/firebase-admin';
import PropertyDetailClientWrapper from './PropertyDetailClientWrapper';

// A server-side only instance of Firebase
const { firestore: serverFirestore } = initializeServerApp();


type Props = {
  params: { id: string };
};

// --- Server-side Metadata Generation ---
export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const compositeId = (await params).id as string;
  if (!compositeId || !compositeId.includes('_')) {
    return {
      title: 'Property Not Found',
      description: 'The requested property could not be found.',
    };
  }

  const idParts = compositeId.split('_');
  const propertyId = idParts.pop() || '';
  const governorate = decodeURIComponent(idParts.join('_'));

  try {
    const docRef = doc(serverFirestore, 'properties', governorate, 'listings', propertyId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return {
        title: 'Property Not Found',
        description: 'The requested property does not exist or has been removed.',
      };
    }

    const property = docSnap.data() as Property;
    const previousImages = (await parent).openGraph?.images || [];
    const mainImage = property.images?.[0];

    return {
      title: `${property.title} | Aqarat Baladi`,
      description: property.description.substring(0, 160), // Truncate for meta description
      openGraph: {
        title: property.title,
        description: property.description.substring(0, 160),
        images: mainImage ? [mainImage, ...previousImages] : [...previousImages],
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Error',
      description: 'An error occurred while fetching property details.',
    };
  }
}

// --- Server Component Page ---
export default async function PropertyDetailPage({ params }: Props) {
  // The server component simply renders the client wrapper,
  // which will then dynamically load the actual view component on the client.
  const { id } = await params;
  return <PropertyDetailClientWrapper compositeId={id} />;
}
