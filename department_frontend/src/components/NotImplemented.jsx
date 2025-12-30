import { useLocation } from 'react-router-dom';

function NotImplemented() {
  const { state } = useLocation();

  return (
    <div className="ml-64 p-6">
      <h2 className="text-2xl font-bold mb-4">Feature Not Implemented</h2>
      <p>This feature is not yet implemented.</p>
      {state?.department_id && (
        <>
          <p><strong>Department ID:</strong> {state.department_id}</p>
          <p><strong>Department Name:</strong> {state.department_name}</p>
          <p><strong>Email:</strong> {state.email}</p>
        </>
      )}
    </div>
  );
}

export default NotImplemented;