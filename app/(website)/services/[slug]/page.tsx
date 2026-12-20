import ServiceDetail from "@/src/views/services/ServiceDetails";

// Next 15+
const Page = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  return <ServiceDetail slug={slug} />;
};
export default Page;