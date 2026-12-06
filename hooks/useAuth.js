import useSWR from "swr";

const fetcher = async (route) => {
  const response = await fetch(route);

  if (!response.ok) {
    if (response.status === 401) return null;
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
};

export default function useAuth() {
  const { data: user, error, mutate } = useSWR("/api/admin-user", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    user,
    loading: user === undefined && !error,
    error,
    mutate,
  };
}
