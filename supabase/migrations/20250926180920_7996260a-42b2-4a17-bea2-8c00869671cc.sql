-- Drop existing policy first
DROP POLICY IF EXISTS "Admin can manage society members in their branch" ON public.society_members;

-- Create the policy with correct branch access through society relationship
CREATE POLICY "Admin can manage society members in their branch" ON public.society_members
  FOR ALL
  TO authenticated
  USING (
    (
      (auth.jwt() ->> 'role') = 'admin'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
    OR false
  )
  WITH CHECK (
    (
      (auth.jwt() ->> 'role') = 'admin'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
    OR
    (
      (auth.jwt() ->> 'role') = 'manager'
      AND society_id IN (
        SELECT s.id FROM public.societies s 
        WHERE s.branch_id = (auth.jwt() ->> 'branch_id')::integer
      )
    )
  );