
import { useState } from 'react';
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { SocietyMember, SocietyCharge } from "@/lib/database.types";

interface BillGenerationData {
  generationMonth: string;
  billDate: string;
  dueDate: string;
  batchName: string;
  notes: string;
}

export const useBillGeneration = (societyId: string, onSuccess: () => void) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const { toast } = useToast();

  const generateBills = async (
    formData: BillGenerationData,
    selectedMembers: string[],
    members: SocietyMember[],
    charges: SocietyCharge | null
  ) => {
    if (selectedMembers.length === 0) {
      toast({
        title: "No Members Selected",
        description: "Please select at least one member to generate bills for.",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);

    try {
      // First create the generation batch
      const { data: batch, error: batchError } = await supabase
        .from('bill_generation_batches')
        .insert({
          society_id: societyId,
          generation_month: `${formData.generationMonth}-01`,
          batch_name: formData.batchName,
          generated_by: (await supabase.auth.getUser()).data.user?.id || '',
        })
        .select()
        .single();

      if (batchError) throw batchError;

      let billCounter = 10001;
      const billsToInsert = [];
      const chargesBreakdown = [];

      for (const memberId of selectedMembers) {
        const member = members.find(m => m.id === memberId);
        if (!member) continue;

        const billNumber = `BILL-${formData.generationMonth.replace('-', '')}-${billCounter.toString().padStart(5, '0')}`;
        
        // Calculate charges
        let totalAmount = 0;
        const maintenanceCharge = charges?.maintenance_charge || 0;
        const parkingCharge = charges?.parking_charge || 0;
        const stiltCharge = member.stilt ? (charges?.stilt_charge || 0) : 0;
        const sinkingCharge = charges?.sinking_charge || 0;
        const repairingCharge = charges?.repairing_charge || 0;

        totalAmount = maintenanceCharge + parkingCharge + stiltCharge + sinkingCharge + repairingCharge;

        const billData = {
          society_id: societyId,
          member_id: memberId,
          flat_number: member.flat_number,
          wing_building_no: member.wing_building_no,
          bill_number: billNumber,
          generation_month: `${formData.generationMonth}-01`,
          bill_date: formData.billDate,
          due_date: formData.dueDate,
          maintenance_charge: maintenanceCharge,
          parking_charge: parkingCharge,
          stilt_charge: stiltCharge,
          sinking_charge: sinkingCharge,
          repairing_charge: repairingCharge,
          total_amount: totalAmount,
          generated_by: (await supabase.auth.getUser()).data.user?.id || '',
          generation_batch_id: batch.id,
          notes: formData.notes,
        };

        billsToInsert.push(billData);
        billCounter++;
      }

      // Insert all bills
      const { data: insertedBills, error: billsError } = await supabase
        .from('auto_generated_bills')
        .insert(billsToInsert)
        .select();

      if (billsError) throw billsError;

      // Create charge breakdown for each bill
      for (const bill of insertedBills || []) {
        const chargeBreakdowns = [
          { bill_id: bill.id, charge_type: 'maintenance', charge_name: 'Monthly Maintenance', amount: bill.maintenance_charge },
          { bill_id: bill.id, charge_type: 'parking', charge_name: 'Parking Charges', amount: bill.parking_charge },
          { bill_id: bill.id, charge_type: 'stilt', charge_name: 'Stilt Charges', amount: bill.stilt_charge },
          { bill_id: bill.id, charge_type: 'sinking', charge_name: 'Sinking Fund', amount: bill.sinking_charge },
          { bill_id: bill.id, charge_type: 'repairing', charge_name: 'Repair Fund', amount: bill.repairing_charge },
        ].filter(charge => charge.amount > 0);

        chargesBreakdown.push(...chargeBreakdowns);
      }

      if (chargesBreakdown.length > 0) {
        const { error: chargesError } = await supabase
          .from('auto_generated_bill_charges')
          .insert(chargesBreakdown);

        if (chargesError) throw chargesError;
      }

      // Update batch with final counts
      await supabase
        .from('bill_generation_batches')
        .update({
          total_bills_generated: billsToInsert.length,
          total_amount: billsToInsert.reduce((sum, bill) => sum + bill.total_amount, 0),
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', batch.id);

      toast({
        title: "Bills Generated Successfully",
        description: `Generated ${billsToInsert.length} bills for ${formData.batchName}`,
      });

      onSuccess();
    } catch (error) {
      console.error('Error generating bills:', error);
      toast({
        title: "Error Generating Bills",
        description: "Failed to generate bills. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return { generateBills, isGenerating };
};
