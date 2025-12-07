import { MetadataRoute } from 'next';
import { getFirestore, collection, query, where, getDocs } from 'firebase/firestore';
import { initializeServerApp } from '@/lib/firebase-admin';
import type { Property } from '@/types';
import { cities } from '@/lib/data';

// Initialize Firebase Admin for server-side operations
const { firestore: db } = initializeServerApp();

const governorates = [...new Set(cities.map(c => c.governorate))];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://aqarat-ca877.web.app';

  // 1. Add static pages
  const staticRoutes = ['', '/properties', '/about', '/contact', '/policies', '/login', '/signup'].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  // 2. Fetch all approved properties
  const allProperties: Property[] = [];
  try {
    const queries = governorates.map(gov => {
      const listingsRef = collection(db, 'properties', gov, 'listings');
      const q = query(listingsRef, where('status', '==', 'approved'));
      return getDocs(q);
    });

    const querySnapshots = await Promise.all(queries);

    querySnapshots.forEach(snapshot => {
      snapshot.forEach(doc => {
        const governorate = doc.ref.parent.parent!.id;
        allProperties.push({
          id: doc.id,
          governorate,
          ...doc.data()
        } as Property);
      });
    });

  } catch (error) {
    console.error("Error fetching properties for sitemap:", error);
  }

  const propertyRoutes = allProperties.map((property) => ({
    url: `${siteUrl}/properties/${property.governorate}_${property.id}`,
    lastModified: property.updatedAt
      ? (typeof property.updatedAt === 'string' ? new Date(property.updatedAt) : property.updatedAt.toDate())
      : (typeof property.createdAt === 'string' ? new Date(property.createdAt) : property.createdAt.toDate()),
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...propertyRoutes];
}
