package operation_setting

import (
	"strconv"
	"strings"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/config"
)

const TokenCreationBlockedUserIDsOption = "token_setting.creation_blocked_user_ids"

// TokenSetting 令牌相关配置
type TokenSetting struct {
	MaxUserTokens          int    `json:"max_user_tokens"` // 每用户最大令牌数量
	CreationBlockedUserIDs string `json:"creation_blocked_user_ids"`
}

// 默认配置
var tokenSetting = TokenSetting{
	MaxUserTokens: 1000, // 默认每用户最多 1000 个令牌
}

func init() {
	// 注册到全局配置管理器
	config.GlobalConfig.Register("token_setting", &tokenSetting)
}

// GetTokenSetting 获取令牌配置
func GetTokenSetting() *TokenSetting {
	return &tokenSetting
}

// GetMaxUserTokens 获取每用户最大令牌数量
func GetMaxUserTokens() int {
	return GetTokenSetting().MaxUserTokens
}

// ValidateTokenCreationBlockedUserIDs 校验逗号分隔的正整数 ID，空名单表示解除限制。
func ValidateTokenCreationBlockedUserIDs(value string) error {
	if strings.TrimSpace(value) == "" {
		return nil
	}
	for part := range strings.SplitSeq(value, ",") {
		id := strings.TrimSpace(part)
		n, err := strconv.Atoi(id)
		if err != nil || n <= 0 || strconv.Itoa(n) != id {
			return common.NewMessage("Invalid user ID")
		}
	}
	return nil
}

// IsTokenCreationBlocked 只在签发模型 API 令牌时检查，与系统配置更新使用同一把锁。
func IsTokenCreationBlocked(userID int) bool {
	common.OptionMapRWMutex.RLock()
	ids := tokenSetting.CreationBlockedUserIDs
	common.OptionMapRWMutex.RUnlock()
	id := strconv.Itoa(userID)
	for part := range strings.SplitSeq(ids, ",") {
		if strings.TrimSpace(part) == id {
			return true
		}
	}
	return false
}
