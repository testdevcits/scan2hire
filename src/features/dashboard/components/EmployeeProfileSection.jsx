import { FiCopy, FiEye, FiEyeOff, FiKey } from "react-icons/fi";
import Button from "../../../components/ui/Button";
import InputField from "../../../components/ui/Input/InputField";
import CustomDropdown from "../../../components/ui/Select/CustomDropdown";
import { Card, ScrollCard } from "./EmployeeDashboardPrimitives";

const EmployeeProfileSection = ({
  profile,
  accountCredentials,
  credentialForm,
  setCredentialForm,
  saveAccountCredential,
  credentialSaving,
  revealedPasswords,
  setRevealedPasswords,
  copyValue,
  deleteAccountCredential,
  passwordForm,
  setPasswordForm,
  changePassword,
  passwordSaving,
}) => (
  <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4">
    <Card className="p-5 lg:col-span-2 flex-shrink-0">
      <h2 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">My Profile</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
        {[
          ["Employee ID", profile?.employeeId],
          ["Email", profile?.email],
          ["Mobile", profile?.mobile],
          ["Department", profile?.department],
          ["Designation", profile?.designation],
          [
            "Joining",
            profile?.dateOfJoining ? new Date(profile.dateOfJoining).toLocaleDateString() : null,
          ],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
            <p className="font-medium text-gray-900 dark:text-gray-100 mt-0.5">{value || "N/A"}</p>
          </div>
        ))}
      </div>
    </Card>

    <ScrollCard title="Saved Account Credentials" action={<FiKey className="text-[#f84525]" />}>
      <form onSubmit={saveAccountCredential} className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
        <CustomDropdown
          label="Account Type"
          value={credentialForm.accountType}
          options={["Email", "Hosting", "Social", "Client Panel", "Other"]}
          onChange={(value) => setCredentialForm((prev) => ({ ...prev, accountType: value }))}
          showPlaceholder={false}
        />
        <InputField
          label="Title"
          name="credentialTitle"
          value={credentialForm.title}
          onChange={(e) => setCredentialForm((prev) => ({ ...prev, title: e.target.value }))}
          required
        />
        <InputField
          label="Login / Email"
          name="credentialLoginId"
          value={credentialForm.loginId}
          onChange={(e) => setCredentialForm((prev) => ({ ...prev, loginId: e.target.value }))}
          required
        />
        <InputField
          label="Password"
          name="credentialPassword"
          type="password"
          passwordToggle
          value={credentialForm.password}
          onChange={(e) => setCredentialForm((prev) => ({ ...prev, password: e.target.value }))}
          required
        />
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300 md:col-span-2">
          Notes
          <textarea
            value={credentialForm.notes}
            onChange={(e) => setCredentialForm((prev) => ({ ...prev, notes: e.target.value }))}
            className="mt-1.5 w-full border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#f84525]/40 focus:border-[#f84525]"
          />
        </label>
        <Button
          text="Save Credential"
          type="submit"
          loading={credentialSaving}
          className="md:col-span-2 justify-self-start"
        />
        <div className="md:col-span-2 space-y-2.5">
          {accountCredentials.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400">No saved credentials yet.</p>
          ) : (
            accountCredentials.map((item) => (
              <div
                key={item._id}
                className="border border-gray-100 dark:border-gray-800 rounded-xl p-3.5 flex flex-col md:flex-row md:items-center gap-3"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{item.title}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{item.accountType}</p>
                  <p className="text-sm break-all mt-1 text-gray-800 dark:text-gray-200">
                    {item.loginId}
                  </p>
                  <p className="text-sm mt-1 tabular-nums text-gray-800 dark:text-gray-200">
                    {revealedPasswords[item._id] ? item.password : "••••••••"}
                  </p>
                  {item.notes ? (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{item.notes}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="unstyled"
                    size="icon"
                    aria-label={revealedPasswords[item._id] ? "Hide password" : "Show password"}
                    onClick={() =>
                      setRevealedPasswords((prev) => ({
                        ...prev,
                        [item._id]: !prev[item._id],
                      }))
                    }
                    className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    {revealedPasswords[item._id] ? <FiEyeOff /> : <FiEye />}
                  </Button>
                  <Button
                    type="button"
                    variant="unstyled"
                    size="icon"
                    aria-label="Copy login"
                    onClick={() => copyValue(item.loginId, "Login")}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <FiCopy />
                  </Button>
                  <Button
                    type="button"
                    variant="unstyled"
                    size="icon"
                    aria-label="Copy password"
                    onClick={() => copyValue(item.password, "Password")}
                    className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <FiCopy />
                  </Button>
                  <Button
                    type="button"
                    variant="unstyled"
                    size="sm"
                    onClick={() => deleteAccountCredential(item._id)}
                    className="border border-red-200 dark:border-red-900 rounded-lg px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </form>
    </ScrollCard>

    <Card className="p-5">
      <form onSubmit={changePassword} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <h2 className="font-semibold text-gray-900 dark:text-gray-100 md:col-span-2">
          Update Password
        </h2>
        <InputField
          label="Current Password"
          name="currentPassword"
          type="password"
          passwordToggle
          value={passwordForm.currentPassword}
          onChange={(e) =>
            setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
          }
          required
        />
        <InputField
          label="New Password"
          name="newPassword"
          type="password"
          passwordToggle
          value={passwordForm.newPassword}
          onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
          required
        />
        <Button
          text={passwordSaving ? "Updating..." : "Update Password"}
          loading={passwordSaving}
          type="submit"
          className="md:col-span-2 justify-self-start"
        />
      </form>
    </Card>
  </div>
);

export default EmployeeProfileSection;
