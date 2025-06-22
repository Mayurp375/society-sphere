
import { useState, useEffect } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { SocietyMember, SocietyCharge } from "@/lib/database.types";

export const useAutoGenerateBillData = (societyId: string) => {
  const [members, setMembers] = useState<SocietyMember[]>([]);
  const [charges, setCharges] = useState<SocietyCharge | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch active society members
        const { data: membersData, error: membersError } = await supabase
          .from('society_members')
          .select('*')
          .eq('society_id', societyId)
          .eq('status', 'active')
          .order('flat_number');

        if (membersError) throw membersError;

        // Fetch society charges
        const { data: chargesData, error: chargesError } = await supabase
          .from('society_charges')
          .select('*')
          .eq('society_id', societyId)
          .single();

        if (chargesError && chargesError.code !== 'PGRST116') {
          throw chargesError;
        }

        setMembers(membersData || []);
        setCharges(chargesData);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: "Error Loading Data",
          description: "Failed to load members or charges data.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    if (societyId) {
      fetchData();
    }
  }, [societyId, toast]);

  return { members, charges, isLoading };
};
