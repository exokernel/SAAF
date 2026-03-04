#!/bin/bash
# JSON object to pass to Lambda Function
json={"\"name\"":"\"Susan\u0020Smith\",\"param1\"":1,\"param2\"":2,\"param3\"":3}
echo "Invoking Lambda function using API Gateway"
time output=`curl -s -H "Content-Type: application/json" -X POST -d $json https://q1pty6ewgc.execute-api.us-east-2.amazonaws.com/test-deploy`
echo “”
echo ""
echo "JSON RESULT:"
echo $output | jq
echo ""
echo "Invoking Lambda function using AWS CLI (Boto3)"
time output=`aws lambda invoke --invocation-type RequestResponse --cli-binary-format raw-in-base64-out --function-name hello-uwt --region us-east-2 --payload $json /dev/stdout | head -n 1 | head -c -2 ; echo`
echo ""
echo "JSON RESULT:"
echo $output | jq
echo ""
echo "Invoking Lambda function using Function URL"
time output=`curl -s -H "Content-Type: application/json" -X POST -d $json https://mdyaoju2pu3mojmyuj2npqydsi0szjfu.lambda-url.us-east-2.on.aws/`
echo ""
echo ""
echo "JSON RESULT:"
echo $output | jq
echo ""
