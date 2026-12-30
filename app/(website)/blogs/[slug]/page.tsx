import BlogDetailsPage from "@/src/views/blog/blog-details/Index";

interface Props {
  params: Promise<{ slug: string }>;
}

const Page = ({ params }: Props) => {
  return <BlogDetailsPage params={params} />;
};

export default Page;