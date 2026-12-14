import MakeupServiceDetailsPage from "@/src/views/services/makeup/MakeupDetails";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function Page({ params }: PageProps) {
  const { slug } = await params;

  console.log("Service slug:", slug);
  console.log(slug)

  return <MakeupServiceDetailsPage />;
}